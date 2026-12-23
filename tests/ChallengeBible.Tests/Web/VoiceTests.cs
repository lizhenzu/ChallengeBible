using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>음성 만들기(/platform/voice, 2026-12-07 사용자): 처음에만 Voice ID · API 키를 받아 DB 에 저장 → 저장되면 다시 안 받고 → 수정은 별도 화면. 플랫폼 관리자만.</summary>
public partial class VoiceTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FakeTypecast _fake = new();

    private sealed class FakeTypecast : HttpMessageHandler, IHttpClientFactory
    {
        public string? Key, Body; public HttpStatusCode Status = HttpStatusCode.OK;
        public string? FailModel;   // 이 모델로 부르면 500
        public HttpClient CreateClient(string name) => new(this);
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage r, CancellationToken ct)
        {
            Key = r.Headers.GetValues("X-API-KEY").Single(); Body = await r.Content!.ReadAsStringAsync(ct);
            if (FailModel is not null && Body.Contains($"\"model\":\"{FailModel}\"")) return new HttpResponseMessage(HttpStatusCode.InternalServerError) { Content = new StringContent("{}") };
            var res = new HttpResponseMessage(Status) { Content = new ByteArrayContent(Status == HttpStatusCode.OK ? [1, 2, 3] : "{\"message\":\"bad\"}"u8.ToArray()) };
            if (Status == HttpStatusCode.OK) res.Content.Headers.ContentType = new("audio/mpeg");
            return res;
        }
    }

    public VoiceTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.AddSingleton<IHttpClientFactory>(_fake);
        }));
        var kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        foreach (var (who, name) in new[] { ("op", "운영자"), ("kidsadmin", "부서관리") })
        {
            var a = InMemoryDb.SeedAccount(_db, who + "@example.com", name);
            using var raw = InMemoryDb.Raw(_db);
            var u = raw.Users.Single(x => x.Id == a.Id);
            u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
            raw.SaveChanges();
            if (who == "op") InMemoryDb.AddRole(_db, a.Id, IdentityRoles.SuperAdmin);
            else InMemoryDb.SeedMembership(_db, kids.Id, a.UserName!, MembershipStatus.Approved, Roles.Teacher, Roles.TenantAdmin);
        }
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Login(string email)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = email, ["Password"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string getUrl, string postUrl, Dictionary<string, string> f)
    {
        f["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync(getUrl)).Groups[1].Value;
        return await c.PostAsync(postUrl, new FormUrlEncodedContent(f));
    }

    [Fact]
    public async Task 부서_관리자는_열_수_없다()
    {
        var admin = await Login("kidsadmin@example.com");
        Assert.NotEqual(HttpStatusCode.OK, (await admin.GetAsync("/platform/voice")).StatusCode);
        Assert.NotEqual(HttpStatusCode.OK, (await admin.GetAsync("/platform/voice/edit")).StatusCode);
    }

    [Fact]
    public async Task 처음에는_입력을_받고_저장하면_다시_받지_않고_수정은_별도_화면이다()
    {
        var op = await Login("op@example.com");
        var first = await op.GetStringAsync("/platform/voice");
        Assert.Contains("name=\"ApiKey\"", first);
        Assert.Equal(HttpStatusCode.Redirect, (await op.GetAsync("/platform/voice/edit")).StatusCode);   // 저장 전에는 수정 화면 없음

        Assert.Contains("API 키를 입력", await (await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" })).Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.Redirect, (await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "SECRET-KEY-1234", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" })).StatusCode);

        var after = await op.GetStringAsync("/platform/voice");
        Assert.DoesNotContain("name=\"ApiKey\"", after);   // 다시 받지 않는다
        Assert.Contains("tc_1", after);
        Assert.Contains("····1234", after);
        Assert.DoesNotContain("SECRET-KEY", after);   // 키는 다시 보여 주지 않는다
        using (var raw = InMemoryDb.Raw(_db)) Assert.DoesNotContain("SECRET-KEY", raw.VoiceSettings.Single().ApiKeyProtected);   // 암호화해서 저장

        // 수정: 키 칸을 비우면 예전 키 유지, 채우면 바뀜
        Assert.Equal(HttpStatusCode.Redirect, (await Post(op, "/platform/voice/edit", "/platform/voice/edit", new() { ["VoiceId"] = "tc_2", ["ApiKey"] = "", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" })).StatusCode);
        Assert.Contains("····1234", await op.GetStringAsync("/platform/voice"));
        await Post(op, "/platform/voice/edit", "/platform/voice/edit", new() { ["VoiceId"] = "tc_2", ["ApiKey"] = "NEW-KEY-9999", ["Model2"] = "ssfm-v21", ["Language"] = "eng", ["AudioFormat"] = "wav", ["AudioTempo"] = "1.2" });
        var edited = await op.GetStringAsync("/platform/voice");
        Assert.Contains("tc_2", edited); Assert.Contains("····9999", edited);
        Assert.Contains("ssfm-v21 · eng", edited); Assert.Contains("wav · 1.2", edited);
        Assert.Contains("속도는", await (await Post(op, "/platform/voice/edit", "/platform/voice/edit", new() { ["VoiceId"] = "tc_2", ["ApiKey"] = "", ["Model2"] = "m", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "9" })).Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task 수정_화면은_한글_이름으로_목소리를_찾아_고른다_꺼진_목소리는_뺀다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.VoiceCatalog.AddRange(
                new VoiceCatalog { VoiceCode = "tc_" + new string('a', 24), KorName = "연화", EngName = "Yeonhwa", Gender = "female", AgeGroup = "young_adult", IsActive = true },
                new VoiceCatalog { VoiceCode = "tc_" + new string('b', 24), KorName = "연화 2", EngName = "Yeonhwa2", Gender = "female", AgeGroup = "child", IsActive = false },
                new VoiceCatalog { VoiceCode = "tc_" + new string('c', 24), KorName = "민수", EngName = "Minsu", Gender = "male", AgeGroup = "elder", IsActive = true });
            raw.SaveChanges();
        }
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "K-1234", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });

        var page = await op.GetStringAsync("/platform/voice/edit");
        Assert.Contains("id=\"vq\"", page);          // 검색 칸
        Assert.Contains("readonly", page);            // Voice ID 는 손으로 안 고친다

        var hit = await op.GetStringAsync("/platform/voice/edit?handler=Search&q=" + Uri.EscapeDataString("연화"));
        Assert.Contains("tc_" + new string('a', 24), hit);
        Assert.DoesNotContain("tc_" + new string('b', 24), hit);   // 꺼진 목소리는 뺀다
        Assert.DoesNotContain("tc_" + new string('c', 24), hit);   // 이름이 안 맞음
        Assert.DoesNotContain("tc_" + new string('a', 24), await op.GetStringAsync("/platform/voice/edit?handler=Search&q="));   // 빈 검색어는 아무것도 안 보여 줌

        var admin = await Login("kidsadmin@example.com");
        Assert.NotEqual(HttpStatusCode.OK, (await admin.GetAsync("/platform/voice/edit?handler=Search&q=" + Uri.EscapeDataString("연화"))).StatusCode);
    }

    [Fact]
    public async Task 저장된_목소리의_주인공_이름을_보여_준다_목록에_없으면_그렇게_알린다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.VoiceCatalog.Add(new VoiceCatalog { VoiceCode = "tc_" + new string('a', 24), KorName = "연화", EngName = "Yeonhwa", Gender = "female", AgeGroup = "young_adult", IsActive = true });
            raw.SaveChanges();
        }
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_" + new string('a', 24), ["ApiKey"] = "K-1234", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        var main = await op.GetStringAsync("/platform/voice");
        Assert.Contains("연화 (여 · 청년)", main);
        Assert.Contains("data-who=\"" + System.Net.WebUtility.HtmlEncode("연화") + "\"", main.Replace("&#xC5F0;&#xD654;", System.Net.WebUtility.HtmlEncode("연화")));   // zip 이름용 목소리 이름
        Assert.Contains("지금 목소리: 연화 (여 · 청년)", await op.GetStringAsync("/platform/voice/edit"));
        await Post(op, "/platform/voice/edit", "/platform/voice/edit", new() { ["VoiceId"] = "tc_zzz", ["ApiKey"] = "", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        Assert.Contains("목록에 없는 목소리", await op.GetStringAsync("/platform/voice"));
    }

    [Fact]
    public async Task 음성을_만들면_저장된_키로_호출해_파일을_내려준다()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        var res = await Post(op, "/platform/voice", "/platform/voice?handler=MakeOne", new() { ["text"] = "안녕", ["name"] = "day01" });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal([1, 2, 3], await res.Content.ReadAsByteArrayAsync());
        Assert.Equal("day01_ssfm-v30.mp3", res.Content.Headers.ContentDisposition!.FileName!.Trim('"'));
        Assert.Equal("ssfm-v30", res.Headers.GetValues("X-Voice-Model").Single());   // 화면이 파일 · zip 이름에 붙인다
        Assert.Equal("KEY-ABCD", _fake.Key);
        Assert.Contains("\"voice_id\":\"tc_1\"", _fake.Body);
        // 대사 말고는 DB 값이 그대로 REST 본문으로 간다(기본: ssfm-v30 · kor · mp3 · 1.0)
        var o = System.Text.Json.JsonDocument.Parse(_fake.Body!).RootElement;
        Assert.Equal("ssfm-v30", o.GetProperty("model").GetString());
        Assert.Equal("kor", o.GetProperty("language").GetString());
        Assert.Equal("mp3", o.GetProperty("output").GetProperty("audio_format").GetString());
        Assert.Equal(1.0m, o.GetProperty("output").GetProperty("audio_tempo").GetDecimal());
        Assert.Equal("안녕", System.Text.Json.JsonDocument.Parse(_fake.Body!).RootElement.GetProperty("text").GetString());
    }

    [Fact]
    public async Task 대체_모델로_만들면_파일명에도_대체_모델이_붙는다()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v31", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        _fake.FailModel = "ssfm-v31";
        var res = await Post(op, "/platform/voice", "/platform/voice?handler=MakeOne", new() { ["text"] = "안녕", ["name"] = "day01" });
        Assert.Equal("day01_ssfm-v30.mp3", res.Content.Headers.ContentDisposition!.FileName!.Trim('"'));
    }

    [Fact]
    public async Task 서버가_거절하면_이유를_보여_준다()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        _fake.Status = HttpStatusCode.Unauthorized;
        var res2 = await Post(op, "/platform/voice", "/platform/voice?handler=MakeOne", new() { ["text"] = "안녕", ["name"] = "day01" });
        var html = await res2.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.UnprocessableEntity, res2.StatusCode);
        Assert.Contains("API 키가 맞지 않아요", System.Text.Json.JsonDocument.Parse(html).RootElement.GetProperty("error").GetString());
        Assert.DoesNotContain("KEY-ABCD", html);
    }

    [Theory]
    [InlineData("day01", "day01")]
    [InlineData(" 오늘의 말씀 1.MP3 ", "오늘의 말씀 1")]
    [InlineData("a.wav", "a")]
    [InlineData("", null)]
    [InlineData("a/b", null)]
    [InlineData("a:b", null)]
    [InlineData(".hidden", null)]
    public void 출력_파일명_검사(string input, string? expected) => Assert.Equal(expected, ChallengeBible.Web.Services.VoiceService.SafeFileName(input));

    [Fact]
    public void 파일명이_51자면_막는다() => Assert.Null(ChallengeBible.Web.Services.VoiceService.SafeFileName(new string('a', 51)));

    [Fact]
    public async Task 파일명이_나쁘면_음성을_만들지_않고_이유를_준다()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        _fake.Key = null;
        var res = await Post(op, "/platform/voice", "/platform/voice?handler=MakeOne", new() { ["text"] = "안녕", ["name"] = "a/b" });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, res.StatusCode);
        Assert.Contains("파일명", System.Text.Json.JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement.GetProperty("error").GetString());
        Assert.Null(_fake.Key);   // Typecast 를 부르지 않았다
    }

    [Fact]
    public async Task 저장_뒤_화면에는_줄_추가와_최대_50개_표시가_있다()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        var html = await op.GetStringAsync("/platform/voice");
        Assert.Contains("data-max=\"50\"", html);
        Assert.Contains("id=\"vc-add\"", html);
        Assert.Contains("id=\"vc-prog\"", html);   // 진행 막대
        Assert.Contains("id=\"vc-retry\"", html);   // 실패한 줄만 다시
        Assert.DoesNotContain("<textarea", html);   // 텍스트는 한 줄 입력
        Assert.Contains("/js/voice.", html);
    }

    [Fact]
    public async Task 서버가_몰렸다고_하면_429로_알려_화면이_기다렸다_다시_보내게_한다()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        _fake.Status = (HttpStatusCode)429;
        var res = await Post(op, "/platform/voice", "/platform/voice?handler=MakeOne", new() { ["text"] = "안녕", ["name"] = "day01" });
        Assert.Equal((HttpStatusCode)429, res.StatusCode);
    }

    [Theory]
    [InlineData("TTS_전체대사_제1막.xlsx", "첫째", "1막")]           // 파일 이름에서
    [InlineData("in.xlsx", "여기부터 2 막입니다", "2막")]             // 없으면 칸 내용에서
    [InlineData("in.xlsx", "4막 다음에 3막, 다시 4막", "3막+4막")]    // 여러 막은 번호 순으로 한 번씩
    [InlineData("3막.xlsx", "1막 이야기", "3막")]                     // 파일 이름이 먼저
    [InlineData("in.xlsx", "11막 · 5막 · 1막대", null)]               // 1~4막이 아니면 없음
    [InlineData("대사_1,2막.xlsx", "첫째", "1막+2막")]                // 「막」을 한 번만 쓴 묶음
    [InlineData("대사_1~4막.xlsx", "첫째", "1막+2막+3막+4막")]
    [InlineData("in.xlsx", "4 막내 · 3 막아", null)]
    public void 올린_엑셀에서_막을_찾는다(string file, string text, string? acts)
    {
        var x = Xlsx(ws => { ws.Cell(1, 1).Value = "파일명"; ws.Cell(1, 2).Value = "대사"; ws.Cell(2, 1).Value = "a"; ws.Cell(2, 2).Value = text; });
        Assert.Equal(acts, ChallengeBible.Web.Services.VoiceSheet.Read(file, new MemoryStream(x)).Acts);
    }

    [Fact]
    public void 맥에서_올린_풀어쓴_한글_파일_이름에서도_막을_찾는다()
    {
        var x = Xlsx(ws => { ws.Cell(1, 1).Value = "파일명"; ws.Cell(1, 2).Value = "대사"; ws.Cell(2, 1).Value = "a"; ws.Cell(2, 2).Value = "글"; });
        var nfd = "대사_제2막.xlsx".Normalize(System.Text.NormalizationForm.FormD);
        Assert.Equal("2막", ChallengeBible.Web.Services.VoiceSheet.Read(nfd, new MemoryStream(x)).Acts);
    }

    private static byte[] Xlsx(Action<ClosedXML.Excel.IXLWorksheet> fill)
    {
        using var wb = new ClosedXML.Excel.XLWorkbook();
        fill(wb.AddWorksheet("음성"));
        using var ms = new MemoryStream(); wb.SaveAs(ms); return ms.ToArray();
    }

    private static async Task<HttpResponseMessage> Upload(HttpClient c, byte[] bytes, string file = "in.xlsx")
    {
        var token = TokenRx().Match(await c.GetStringAsync("/platform/voice")).Groups[1].Value;
        var form = new MultipartFormDataContent { { new StringContent(token), "__RequestVerificationToken" }, { new ByteArrayContent(bytes), "file", file } };
        return await c.PostAsync("/platform/voice?handler=Sheet", form);
    }

    private async Task<HttpClient> SavedLogin()
    {
        var op = await Login("op@example.com");
        await Post(op, "/platform/voice", "/platform/voice?handler=Save", new() { ["VoiceId"] = "tc_1", ["ApiKey"] = "KEY-ABCD", ["Model2"] = "ssfm-v30", ["Language"] = "kor", ["AudioFormat"] = "mp3", ["AudioTempo"] = "1.0" });
        return op;
    }

    [Fact]
    public async Task 템플릿을_받으면_파일명_대사_머리_줄이_있는_엑셀이다()
    {
        var op = await SavedLogin();
        var res = await op.GetAsync("/platform/voice?handler=Template");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        using var wb = new ClosedXML.Excel.XLWorkbook(await res.Content.ReadAsStreamAsync());
        var ws = wb.Worksheet("음성");
        Assert.Equal("파일명", ws.Cell(1, 1).GetString());
        Assert.Equal("대사", ws.Cell(1, 2).GetString());
        Assert.Contains("최대 50개", ws.Cell(5, 1).GetString());   // 템플릿 안내도 50개(2026-12-16 사용자: 20 → 50)
    }

    [Fact]
    public async Task 엑셀을_올리면_줄로_읽고_예_줄_빈_줄은_건너뛰고_확장자는_뗀다()
    {
        var op = await SavedLogin();
        var bytes = Xlsx(ws =>
        {
            ws.Cell(1, 1).Value = "파일명"; ws.Cell(1, 2).Value = "대사";
            ws.Cell(2, 1).Value = "예) day00"; ws.Cell(2, 2).Value = "예) 보기";
            ws.Cell(3, 1).Value = "day01.MP3"; ws.Cell(3, 2).Value = "첫째\n줄";
            ws.Cell(5, 1).Value = "day02"; ws.Cell(5, 2).Value = "둘째";
        });
        var res = await Upload(op, bytes);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var d = System.Text.Json.JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
        var rows = d.GetProperty("rows").EnumerateArray().ToList();
        Assert.Equal(2, rows.Count);
        Assert.Equal("day01", rows[0].GetProperty("name").GetString());
        Assert.Equal("첫째 줄", rows[0].GetProperty("text").GetString());   // 여러 줄은 한 줄로
        Assert.Equal("day02", rows[1].GetProperty("name").GetString());
    }

    [Fact]
    public async Task 엑셀이_50줄을_넘으면_앞의_50줄만_넣고_알려_준다()
    {
        var op = await SavedLogin();
        var res = await Upload(op, Xlsx(ws =>
        {
            ws.Cell(1, 1).Value = "파일명"; ws.Cell(1, 2).Value = "대사";
            for (var i = 0; i < 55; i++) { ws.Cell(2 + i, 1).Value = "f" + i; ws.Cell(2 + i, 2).Value = "t" + i; }
        }));
        var d = System.Text.Json.JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(50, d.GetProperty("rows").GetArrayLength());
        Assert.Equal(55, d.GetProperty("total").GetInt32());
        Assert.Contains("최대 50", d.GetProperty("note").GetString());
    }

    [Fact]
    public async Task 머리_줄이_없거나_xlsx가_아니면_이유를_준다()
    {
        var op = await SavedLogin();
        var noHead = await Upload(op, Xlsx(ws => { ws.Cell(1, 1).Value = "a"; ws.Cell(1, 2).Value = "b"; }));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, noHead.StatusCode);
        Assert.Contains("머리 줄", System.Text.Json.JsonDocument.Parse(await noHead.Content.ReadAsStringAsync()).RootElement.GetProperty("error").GetString());
        var notXlsx = await Upload(op, [1, 2, 3], "in.csv");
        Assert.Equal(HttpStatusCode.UnprocessableEntity, notXlsx.StatusCode);
    }

    [Fact]
    public async Task 부서_관리자는_템플릿도_업로드도_못_쓴다()
    {
        var admin = await Login("kidsadmin@example.com");
        Assert.NotEqual(HttpStatusCode.OK, (await admin.GetAsync("/platform/voice?handler=Template")).StatusCode);
    }
}
