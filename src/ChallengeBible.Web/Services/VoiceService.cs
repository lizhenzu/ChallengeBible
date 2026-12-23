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

/// <summary>한 번의 음성 만들기 결과. 성공이면 Audio 와 실제로 만든 모델(덩어리마다 다르면 + 로 잇는다), 실패면 Error.</summary>
public sealed record VoiceResult(byte[]? Audio, string? ContentType, string? Error, bool Retry = false, string? Model = null);

/// <summary>
/// 음성 만들기(Typecast REST). Voice ID · API 키는 DB 에 한 번 저장(키는 암호화), 화면에서는 키를 다시 보여 주지 않는다.
/// 플랫폼 관리자만(호출하는 화면이 정책으로 막는다 + 저장은 한 번 더 확인).
/// </summary>
public sealed class VoiceService(ISystemDb systemDb, TimeProvider time, IDataProtectionProvider dp, IHttpClientFactory http, Microsoft.Extensions.Logging.ILogger<VoiceService> log)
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

    // ── Typecast 호출 스펙(2026-12-19 사용자: 값은 그대로 적용) ──
    public const string PrimaryModel = "ssfm-v31", FallbackModel = "ssfm-v30", DefaultLanguage = "kor", DefaultFormat = "wav", EmotionType = "smart", KeyEnv = "TYPECAST_API_KEY";
    public const int TargetLufs = -14, AudioPitch = 0, MaxTotal = 20000, MaxRetry = 3;
    private static readonly System.Text.RegularExpressions.Regex SentenceRx = new(
        @".+?(?:[。！？]+[""'”’)\]]*|[.!?…]+[""'”’)\]]*(?=\s|$)|$)", System.Text.RegularExpressions.RegexOptions.Compiled);

    internal sealed record Chunk(string Text, string First, string Last);
    private sealed record Attempt(VoiceResult Result, int Status, bool Ok);

    /// <summary>문장 단위로 쪼개 한 덩어리가 MaxText(2000자)를 넘지 않게 묶는다. 한 문장이 2000자를 넘으면 그 문장만 글자 수로 자른다.</summary>
    internal static List<Chunk> Split(string text)
    {
        var sentences = new List<string>();
        foreach (var line in text.Split('\n'))
            foreach (System.Text.RegularExpressions.Match m in SentenceRx.Matches(line.Trim()))
            {
                var sn = m.Value.Trim(); if (sn.Length == 0) continue;
                for (var i = 0; i < sn.Length; i += MaxText) sentences.Add(sn.Substring(i, Math.Min(MaxText, sn.Length - i)));
            }
        var chunks = new List<Chunk>(); var cur = new List<string>(); var len = 0;
        void Flush() { if (cur.Count == 0) return; chunks.Add(new(string.Join(" ", cur), cur[0], cur[^1])); cur = new(); len = 0; }
        foreach (var sn in sentences) { if (len + sn.Length + (cur.Count > 0 ? 1 : 0) > MaxText) Flush(); len += sn.Length + (cur.Count > 0 ? 1 : 0); cur.Add(sn); }
        Flush();
        return chunks;
    }

    /// <summary>저장된 Voice ID 로 Typecast(POST /v1/text-to-speech, 스트리밍 아님)를 불러 음성을 만든다. 키는 환경변수 TYPECAST_API_KEY 우선, 없으면 저장된 키. 2000자를 넘으면 문장 단위로 나눠 순서대로 부르고 이어 붙인다. 키 · 글은 로그에 남기지 않는다.</summary>
    public async Task<VoiceResult> SynthesizeAsync(string actor, string? text, CancellationToken ct = default)
    {
        var t = (text ?? "").Trim();
        if (t.Length == 0) return new(null, null, "읽을 텍스트를 입력해 주세요.");
        if (t.Length > MaxTotal) return new(null, null, $"텍스트는 {MaxTotal}자까지예요(지금 {t.Length}자).");
        await using var ctx = systemDb.Create(actor);
        var row = await ctx.VoiceSettings.AsNoTracking().OrderBy(x => x.Id).FirstOrDefaultAsync(ct);
        if (row is null) return new(null, null, "Voice ID 와 API 키를 먼저 저장해 주세요.");
        var key = Environment.GetEnvironmentVariable(KeyEnv);
        if (string.IsNullOrWhiteSpace(key)) key = Unprotect(row.ApiKeyProtected);
        if (string.IsNullOrEmpty(key)) return new(null, null, "저장된 API 키를 읽을 수 없어요. 수정에서 다시 입력해 주세요.");

        var chunks = Split(t);
        var parts = new List<byte[]>(); var models = new List<string>(); string? ctype = null;
        for (var i = 0; i < chunks.Count; i++)
        {
            var r = await CallAsync(key, row, chunks[i].Text, i > 0 ? chunks[i - 1].Last : null, i < chunks.Count - 1 ? chunks[i + 1].First : null, ct);
            if (r.Audio is null) return r;
            parts.Add(r.Audio); ctype ??= r.ContentType;
            if (!models.Contains(r.Model!)) models.Add(r.Model!);
        }
        var used = string.Join("+", models);
        if (parts.Count == 1) return new(parts[0], ctype, null, Model: used);
        if (ctype?.Contains("mpeg") == true) return new(parts.SelectMany(p => p).ToArray(), ctype, null, Model: used);
        var wav = MergeWav(parts);
        return wav is null ? new(null, null, "음성 조각을 이어 붙이지 못했어요.") : new(wav, ctype ?? "audio/wav", null, Model: used);
    }

    /// <summary>한 덩어리 호출: 설정의 모델(기본 ssfm-v31)로 보내고, 키 · 크레딧 · 몰림(401 · 402 · 429)이 아닌 오류면 ssfm-v30 으로 한 번 더 보낸다.</summary>
    private async Task<VoiceResult> CallAsync(string key, VoiceSetting row, string text, string? prev, string? next, CancellationToken ct)
    {
        Attempt a = null!;
        foreach (var model in row.Model == FallbackModel ? new[] { FallbackModel } : new[] { row.Model, FallbackModel })
        {
            a = await SendWithRetryAsync(key, row, model, text, prev, next, ct);
            if (a.Ok) return a.Result with { Model = model };
            if (a.Status is 0 or 401 or 402 or 403 or 429) return a.Result;
            if (model != FallbackModel) log.LogWarning("Typecast {Model} 실패(HTTP {Status}) → {Fallback} 로 다시 보냅니다.", model, a.Status, FallbackModel);
        }
        return a.Result;
    }

    /// <summary>429 는 지수 백오프(1 · 2 · 4초)로 최대 3번 다시 보낸다.</summary>
    private async Task<Attempt> SendWithRetryAsync(string key, VoiceSetting row, string model, string text, string? prev, string? next, CancellationToken ct)
    {
        var prompt = new Dictionary<string, object?> { ["emotion_type"] = EmotionType };
        if (!string.IsNullOrWhiteSpace(prev)) prompt["previous_text"] = prev;
        if (!string.IsNullOrWhiteSpace(next)) prompt["next_text"] = next;
        // output 에는 target_lufs 만 보낸다(volume 과 함께 보내면 안 됨)
        var body = System.Text.Json.JsonSerializer.Serialize(new
        {
            voice_id = row.VoiceId, text, model, language = row.Language, prompt,
            output = new { audio_format = row.AudioFormat, target_lufs = TargetLufs, audio_tempo = row.AudioTempo, audio_pitch = AudioPitch }
        });
        for (var attempt = 0; ; attempt++)
        {
            using var req = new HttpRequestMessage(HttpMethod.Post, Endpoint) { Content = new StringContent(body, null, "application/json") };
            req.Headers.Add("X-API-KEY", key);
            try
            {
                using var res = await http.CreateClient("typecast").SendAsync(req, ct);
                var status = (int)res.StatusCode;
                if (res.IsSuccessStatusCode)
                {
                    var bytes = await res.Content.ReadAsByteArrayAsync(ct);
                    return new(new(bytes, res.Content.Headers.ContentType?.MediaType is { Length: > 0 } m ? m : "audio/wav", null), status, true);
                }
                var errBody = await res.Content.ReadAsStringAsync(ct);
                var (msg, code) = ParseError(errBody);
                log.LogWarning("Typecast 오류 HTTP {Status} model={Model} error_code={ErrorCode} message={Message}", status, model, code, msg);
                if (status == 429 && attempt < MaxRetry) { await Task.Delay(TimeSpan.FromSeconds(1 << attempt), ct); continue; }
                return new(new(null, null, Explain(status, errBody), status == 429), status, false);
            }
            catch (HttpRequestException ex) { log.LogWarning(ex, "Typecast 연결 실패"); return new(new(null, null, "음성 서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요."), 0, false); }
            catch (TaskCanceledException) when (!ct.IsCancellationRequested) { log.LogWarning("Typecast 응답 시간 초과"); return new(new(null, null, "음성 서버가 늦어요. 잠시 뒤 다시 해 주세요."), 0, false); }
        }
    }

    /// <summary>오류 응답 JSON 의 message · error_code(없으면 null).</summary>
    public static (string? Message, string? ErrorCode) ParseError(string body)
    {
        try
        {
            using var d = JsonDocument.Parse(body);
            if (d.RootElement.ValueKind != JsonValueKind.Object) return (null, null);
            string? Get(string n) => d.RootElement.TryGetProperty(n, out var v) ? (v.ValueKind == JsonValueKind.String ? v.GetString() : v.ToString()) : null;
            return (Get("message"), Get("error_code"));
        }
        catch (JsonException) { return (null, null); }
    }

    /// <summary>같은 형식의 WAV 여러 개를 하나로(헤더 하나 + 소리 데이터 이어 붙이기). 형식이 다르면 null.</summary>
    internal static byte[]? MergeWav(IReadOnlyList<byte[]> wavs)
    {
        byte[]? fmt = null; var data = new MemoryStream();
        foreach (var w in wavs)
        {
            if (w.Length < 12 || System.Text.Encoding.ASCII.GetString(w, 0, 4) != "RIFF" || System.Text.Encoding.ASCII.GetString(w, 8, 4) != "WAVE") return null;
            byte[]? f = null; var found = false;
            for (var pos = 12; pos + 8 <= w.Length;)
            {
                var id = System.Text.Encoding.ASCII.GetString(w, pos, 4); var size = (long)BitConverter.ToUInt32(w, pos + 4); var body = pos + 8;
                if (id == "fmt ") f = w[body..(int)Math.Min(w.Length, body + size)];
                else if (id == "data") { var n = (int)Math.Min(size, w.Length - body); data.Write(w, body, n); found = true; break; }
                pos = (int)Math.Min(int.MaxValue, body + size + (size & 1));
            }
            if (f is null || !found) return null;
            if (fmt is null) fmt = f; else if (!fmt.AsSpan().SequenceEqual(f)) return null;
        }
        if (fmt is null) return null;
        using var o = new MemoryStream(); using var bw = new BinaryWriter(o);
        bw.Write("RIFF"u8); bw.Write((uint)(4 + 8 + fmt.Length + (fmt.Length & 1) + 8 + data.Length + (data.Length & 1))); bw.Write("WAVE"u8);
        bw.Write("fmt "u8); bw.Write((uint)fmt.Length); bw.Write(fmt); if ((fmt.Length & 1) == 1) bw.Write((byte)0);
        bw.Write("data"u8); bw.Write((uint)data.Length); bw.Write(data.ToArray()); if ((data.Length & 1) == 1) bw.Write((byte)0);
        return o.ToArray();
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
            403 => "Typecast 가 이 계정의 사용을 막았어요(비정상 활동 감지 등). Typecast 계정 상태를 확인해 주세요.",
            404 => "Voice ID 를 찾을 수 없어요. 수정에서 확인해 주세요.",
            422 => "합성할 수 없는 글자가 있거나 Voice ID 형식이 맞지 않아요.",
            429 => "요청이 너무 많아요. 잠시 뒤 다시 해 주세요.",
            >= 500 => $"음성 서버에 문제가 있어요(오류 {status}). 잠시 뒤 다시 해 주세요.",
            _ => $"음성을 만들지 못했어요(오류 {status})."
        };
        return string.IsNullOrWhiteSpace(detail) ? head : $"{head} ({detail})";
    }
}
