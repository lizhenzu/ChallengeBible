using System.Net.Http.Json;
using System.Text.Json;
using ChallengeBible.Infrastructure.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>저장된 설정(키는 끝 4자리만). 텍스트(대사)만 매번 입력하고 나머지는 모두 여기서 바꾼다.</summary>
public sealed record VoiceInfo(string VoiceId, string KeyHint, string Model, string Language, string AudioFormat, decimal AudioTempo, DateTime UpdatedUtc, string? UpdatedBy, string? WhoLabel = null, string? WhoName = null);

/// <summary>목소리 찾기 결과 한 줄(dbo.Voice). Code 가 Voice ID 로 들어간다.</summary>
public sealed record VoiceHit(string Code, string KorName, string EngName, string Gender, string AgeGroup);

/// <summary>고칠 수 있는 값 묶음.</summary>
public sealed record VoiceInput(string? VoiceId, string? ApiKey, string? Model, string? Language, string? AudioFormat, string? AudioTempo);

/// <summary>한 번의 음성 만들기 결과. 성공이면 Audio, 실패면 Error.</summary>
public sealed record VoiceResult(byte[]? Audio, string? ContentType, string? Error, bool Retry = false);

/// <summary>
/// 음성 만들기(Typecast REST). Voice ID · API 키는 DB 에 한 번 저장(키는 암호화), 화면에서는 키를 다시 보여 주지 않는다.
/// 플랫폼 관리자만(호출하는 화면이 정책으로 막는다 + 저장은 한 번 더 확인).
/// </summary>
public sealed class VoiceService(ISystemDb systemDb, TimeProvider time, IDataProtectionProvider dp, IHttpClientFactory http)
{
    public const int MaxText = 2000;
    public static readonly string[] Formats = ["mp3", "wav"];
    public const decimal TempoMin = 0.5m, TempoMax = 2.0m;
    public const int MaxBatch = 50;

    /// <summary>출력 파일명 검사: 확장자(.mp3 · .wav)를 쓰면 떼고, 금지 글자 · 빈 이름 · 50자 초과는 null.</summary>
    public static string? SafeFileName(string? name)
    {
        var n = (name ?? "").Trim();
        foreach (var e in Formats) if (n.EndsWith("." + e, StringComparison.OrdinalIgnoreCase)) { n = n[..^(e.Length + 1)].Trim(); break; }
        if (n.Length is 0 or > 50 || n.StartsWith('.') || n.EndsWith('.')) return null;
        return n.Any(c => char.IsControl(c) || "\\/:*?\"<>|".Contains(c)) ? null : n;
    }

    public const string Endpoint = "https://api.typecast.ai/v1/text-to-speech";
    private const string Purpose = "Voice.ApiKey.v1";
    private IDataProtector Protector => dp.CreateProtector(Purpose);

    public async Task<VoiceInfo?> GetAsync(string actor, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        var row = await ctx.VoiceSettings.AsNoTracking().OrderBy(v => v.Id).FirstOrDefaultAsync(ct);
        if (row is null) return null;
        return new VoiceInfo(row.VoiceId, Hint(Unprotect(row.ApiKeyProtected)), row.Model, row.Language, row.AudioFormat, row.AudioTempo, row.UpdatedUtc, row.UpdatedByUserName, await WhoAsync(ctx, row.VoiceId, ct), await WhoNameAsync(ctx, row.VoiceId, ct));
    }

    /// <summary>저장된 Voice ID 의 한글 이름만(zip 파일 이름용). 목록에 없거나 표를 못 읽으면 null.</summary>
    private static async Task<string?> WhoNameAsync(AppDbContext ctx, string voiceId, CancellationToken ct)
    {
        try
        {
            var id = voiceId.Trim();
            return await ctx.VoiceCatalog.AsNoTracking().Where(x => x.VoiceCode == id).Select(x => x.KorName).FirstOrDefaultAsync(ct);
        }
        catch (Exception e) when (e is not OperationCanceledException) { return null; }
    }

    private static readonly Dictionary<string, string> GenderKo = new() { ["male"] = "남", ["female"] = "여" };
    private static readonly Dictionary<string, string> AgeKo = new() { ["child"] = "어린이", ["teenager"] = "청소년", ["young_adult"] = "청년", ["middle_age"] = "중년", ["elder"] = "어르신" };

    /// <summary>저장된 Voice ID 의 주인공 표시(예: 연화 (여 · 청년)). 목록에 없으면 「목록에 없는 목소리」, 표를 못 읽으면 null(줄을 숨긴다).</summary>
    private static async Task<string?> WhoAsync(AppDbContext ctx, string voiceId, CancellationToken ct)
    {
        try
        {
            var id = voiceId.Trim();
            var v = await ctx.VoiceCatalog.AsNoTracking().Where(x => x.VoiceCode == id).Select(x => new { x.KorName, x.Gender, x.AgeGroup }).FirstOrDefaultAsync(ct);
            if (v is null) return "목록에 없는 목소리";
            var tail = string.Join(" · ", new[] { GenderKo.GetValueOrDefault(v.Gender, v.Gender), AgeKo.GetValueOrDefault(v.AgeGroup, v.AgeGroup) }.Where(x => !string.IsNullOrEmpty(x)));
            return tail.Length == 0 ? v.KorName : $"{v.KorName} ({tail})";
        }
        catch (Exception e) when (e is not OperationCanceledException) { return null; }
    }

    public const int SearchMax = 20;

    /// <summary>한글 이름(KorName)으로 목소리 찾기. 꺼진(IsActive=0) 목소리는 뺀다. 한 번에 최대 20개, 빈 검색어는 빈 목록. 표를 못 읽으면 null.</summary>
    public async Task<IReadOnlyList<VoiceHit>?> SearchVoicesAsync(string actor, string? q, CancellationToken ct = default)
    {
        var t = (q ?? "").Trim();
        if (t.Length == 0 || t.Length > 50) return [];
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException("플랫폼 관리자만 할 수 있어요.");
        try
        {
            var rows = await ctx.VoiceCatalog.AsNoTracking()
                .Where(v => v.IsActive && v.KorName.Contains(t))
                .OrderBy(v => v.KorName).ThenBy(v => v.VoiceCode).Take(SearchMax)
                .ToListAsync(ct);
            return rows.Select(v => new VoiceHit(v.VoiceCode.Trim(), v.KorName, v.EngName, v.Gender, v.AgeGroup)).ToList();
        }
        catch (Exception e) when (e is not OperationCanceledException) { return null; }
    }

    /// <summary>키 끝 4자리만 보여 준다(···abcd).</summary>
    public static string Hint(string? key) => string.IsNullOrEmpty(key) ? "" : "····" + (key.Length > 4 ? key[^4..] : "");

    /// <summary>저장. 처음에는 둘 다 필요하고, 고칠 때는 API 키 칸을 비우면 예전 키를 그대로 쓴다. 문제가 있으면 문구를 돌려준다.</summary>
    public async Task<string?> SaveAsync(string actor, VoiceInput x, CancellationToken ct = default)
    {
        var v = (x.VoiceId ?? "").Trim();
        var k = (x.ApiKey ?? "").Trim();
        var model = (x.Model ?? "").Trim();
        var lang = (x.Language ?? "").Trim().ToLowerInvariant();
        var fmt = (x.AudioFormat ?? "").Trim().ToLowerInvariant();
        if (v.Length == 0) return "Voice ID 를 입력해 주세요.";
        if (v.Length > 100 || k.Length > 300) return "너무 길어요.";
        if (model.Length is 0 or > 50) return "모델을 입력해 주세요(50자까지).";
        if (lang.Length is 0 or > 10) return "언어를 입력해 주세요(예: kor).";
        if (!Formats.Contains(fmt)) return "저장 형식은 mp3 또는 wav 예요.";
        if (!decimal.TryParse((x.AudioTempo ?? "").Trim(), System.Globalization.NumberStyles.Number, System.Globalization.CultureInfo.InvariantCulture, out var tempo)
            || tempo < TempoMin || tempo > TempoMax) return $"속도는 {TempoMin} ~ {TempoMax} 사이 숫자예요(1.0 이 기본).";
        tempo = Math.Round(tempo, 1);
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException("플랫폼 관리자만 할 수 있어요.");
        var row = await ctx.VoiceSettings.OrderBy(r => r.Id).FirstOrDefaultAsync(ct);
        if (row is null && k.Length == 0) return "API 키를 입력해 주세요.";
        var now = time.GetUtcNow().UtcDateTime;
        if (row is null) ctx.VoiceSettings.Add(row = new VoiceSetting { VoiceId = v, ApiKeyProtected = Protector.Protect(k) });
        else if (k.Length > 0) row.ApiKeyProtected = Protector.Protect(k);
        (row.VoiceId, row.Model, row.Language, row.AudioFormat, row.AudioTempo, row.UpdatedUtc, row.UpdatedByUserName) = (v, model, lang, fmt, tempo, now, actor);
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    private string? Unprotect(string s) { try { return Protector.Unprotect(s); } catch { return null; } }

    /// <summary>저장된 Voice ID · 키로 Typecast 를 불러 음성(wav)을 만든다. 키 · 글은 로그에 남기지 않는다.</summary>
    public async Task<VoiceResult> SynthesizeAsync(string actor, string? text, CancellationToken ct = default)
    {
        var t = (text ?? "").Trim();
        if (t.Length == 0) return new(null, null, "읽을 텍스트를 입력해 주세요.");
        if (t.Length > MaxText) return new(null, null, $"텍스트는 {MaxText}자까지예요(지금 {t.Length}자).");
        await using var ctx = systemDb.Create(actor);
        var row = await ctx.VoiceSettings.AsNoTracking().OrderBy(x => x.Id).FirstOrDefaultAsync(ct);
        if (row is null) return new(null, null, "Voice ID 와 API 키를 먼저 저장해 주세요.");
        var key = Unprotect(row.ApiKeyProtected);
        if (string.IsNullOrEmpty(key)) return new(null, null, "저장된 API 키를 읽을 수 없어요. 수정에서 다시 입력해 주세요.");

        using var req = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(new { voice_id = row.VoiceId, text = t, model = row.Model, language = row.Language, output = new { audio_format = row.AudioFormat, audio_tempo = row.AudioTempo } })
        };
        req.Headers.Add("X-API-KEY", key);
        try
        {
            using var res = await http.CreateClient("typecast").SendAsync(req, ct);
            if (res.IsSuccessStatusCode)
            {
                var bytes = await res.Content.ReadAsByteArrayAsync(ct);
                return new(bytes, res.Content.Headers.ContentType?.MediaType is { Length: > 0 } m ? m : "audio/wav", null);
            }
            return new(null, null, Explain((int)res.StatusCode, await res.Content.ReadAsStringAsync(ct)), res.StatusCode == System.Net.HttpStatusCode.TooManyRequests);
        }
        catch (HttpRequestException) { return new(null, null, "음성 서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요."); }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested) { return new(null, null, "음성 서버가 늦어요. 잠시 뒤 다시 해 주세요."); }
    }

    /// <summary>실패 이유를 알기 쉬운 말로. 서버가 준 message 가 있으면 덧붙인다.</summary>
    public static string Explain(int status, string body)
    {
        string? detail = null;
        try
        {
            using var d = JsonDocument.Parse(body);
            if (d.RootElement.ValueKind == JsonValueKind.Object && d.RootElement.TryGetProperty("message", out var m) && m.ValueKind == JsonValueKind.String) detail = m.GetString();
        }
        catch (JsonException) { }
        var head = status switch
        {
            401 => "API 키가 맞지 않아요. 수정에서 키를 다시 입력해 주세요.",
            402 => "크레딧이 부족해요.",
            404 => "Voice ID 를 찾을 수 없어요. 수정에서 확인해 주세요.",
            422 => "Voice ID 나 텍스트 형식이 맞지 않아요.",
            429 => "요청이 너무 많아요. 잠시 뒤 다시 해 주세요.",
            _ => $"음성을 만들지 못했어요(오류 {status})."
        };
        return string.IsNullOrWhiteSpace(detail) ? head : $"{head} ({detail})";
    }
}
