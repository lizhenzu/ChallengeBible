using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging.Abstractions;

namespace ChallengeBible.Tests.Web;

/// <summary>AI 퀴즈 출제(ADR 0164, R-398): 그날 말씀 본문 → 클로드 → 문제 10개 → 하나 골라 등록. 플랫폼 관리자만.</summary>
public partial class QuizAiTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Key = "sk-ant-SECRET-4f2a", Page = "/platform/quiz-ai?date=2027-01-04", Setting = "/platform/quiz-ai/setting";
    private static readonly DateOnly Day = new(2027, 1, 4);
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FakeAi _ai = new();
    private readonly string _op;

    internal sealed class FakeAi : IQuizAiClient
    {
        public int Calls; public string? Key, Model, System, User, Error;
        public string Json = Sample();
        public TaskCompletionSource? Gate;
        public async Task<QuizAiReply> AskAsync(string apiKey, string model, string system, string user, CancellationToken ct)
        {
            Interlocked.Increment(ref Calls);
            (Key, Model, System, User) = (apiKey, model, system, user);
            if (Gate is not null) await Gate.Task.WaitAsync(ct);
            return Error is null ? new(Json, model, 1200, 5000) : throw new QuizAiException(Error);
        }
    }

    internal static object Item(int n, int correct = 3, string[]? choices = null, string? hint = null) => new
    {
        type = "내용 확인", verse = $"시편 23편 {n}절", background = $"배경 {n}", question = $"AI 문제 {n}?", choices = choices ?? [$"가{n}", $"나{n}", $"다{n}", $"라{n}"], correctNumber = correct, hint = hint ?? $"힌트 {n}",
    };
    internal static string Sample(int count = 10) => JsonSerializer.Serialize(new { items = Enumerable.Range(1, count).Select(n => Item(n)) });

    public QuizAiTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<IQuizAiClient>();
            s.AddSingleton<IQuizAiClient>(_ai);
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
        _op = "op@example.com";
        using var db = InMemoryDb.Raw(_db);
        db.DailyWords.Add(new DailyWord { ExposeDate = Day, BookId = 19, StartChapter = 23, StartVerse = 1, EndChapter = 23, EndVerse = 2, Title = "여호와는 나의 목자", Status = ContentStatus.Published, Summary = "다윗의 노래" });
        foreach (var (c, v, t) in new[] { ((short)22, (short)31, "앞 장 구절"), ((short)23, (short)1, "여호와는 나의 목자시니"), ((short)23, (short)2, "푸른 풀밭에 누이시며"), ((short)23, (short)3, "범위 밖 구절") })
            db.BibleVerses.Add(new BibleVerse { TranslationId = 1, BookId = 19, Chapter = c, Verse = v, Text = t });
        db.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();
    [GeneratedRegex("name=\"stamp\" value=\"(\\d+)\"")]
    private static partial Regex StampRx();

    private async Task<HttpClient> Login(string email = "op@example.com")
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = email, ["Password"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string url, params (string, string)[] f)
    {
        var token = TokenRx().Match(await c.GetStringAsync(Setting)).Groups[1].Value;
        return await c.PostAsync(url, new FormUrlEncodedContent(f.Append(("__RequestVerificationToken", token)).Select(x => new KeyValuePair<string, string>(x.Item1, x.Item2))));
    }
    private static Task<HttpResponseMessage> Start(HttpClient c, bool again = false) => Post(c, Page + "&handler=Start", ("again", again ? "true" : "false"));
    private static Task<HttpResponseMessage> SaveKey(HttpClient c, string key = Key, string model = "claude-opus-5-6", string prompt = "") => Post(c, Setting, ("ApiKey", key), ("AiModel", model), ("Prompt", prompt));

    private static async Task<string> Html(HttpClient c, string url) => WebUtility.HtmlDecode(await c.GetStringAsync(url));

    private QuizAiDraft Draft() { using var raw = InMemoryDb.Raw(_db); return raw.QuizAiDrafts.Single(); }
    private async Task<QuizAiDraft> Finished()
    {
        for (var i = 0; i < 200; i++) { if (Draft() is { Status: not QuizAiDraft.Running } d) return d; await Task.Delay(25); }
        throw new TimeoutException("만들기가 끝나지 않았다");
    }
    private async Task<HttpClient> Ready()
    {
        var op = await Login();
        await SaveKey(op);
        await Start(op);
        await Finished();
        return op;
    }
    private static async Task<string> Stamp(HttpClient c) => StampRx().Match(await c.GetStringAsync(Page)).Groups[1].Value;

    [Fact]
    public async Task 부서_관리자는_화면도_만들기도_등록도_설정도_못_한다()
    {
        var admin = await Login("kidsadmin@example.com");
        foreach (var u in new[] { Page, Setting, Page + "&handler=Status" }) Assert.NotEqual(HttpStatusCode.OK, (await admin.GetAsync(u)).StatusCode);
        using var scope = _app.Services.CreateScope();
        var svc = scope.ServiceProvider.GetRequiredService<QuizAiService>();
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => svc.StartAsync("kidsadmin@example.com", Day, true));
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => svc.RegisterAsync("kidsadmin@example.com", Day, 0, 0, true));
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => svc.SettingAsync("kidsadmin@example.com"));
        Assert.Equal(0, _ai.Calls);
    }

    [Fact]
    public async Task 키는_암호화해서_저장하고_끝_4자리만_보이며_비우면_예전_키를_쓴다()
    {
        var op = await Login();
        Assert.Contains("API 키를 넣어 주세요", await (await SaveKey(op, "")).Content.ReadAsStringAsync());
        Assert.Contains("한글이 섞여", await (await SaveKey(op, "키 한글")).Content.ReadAsStringAsync());
        Assert.Contains("모델을 골라", await (await SaveKey(op, Key, "gpt")).Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.Redirect, (await SaveKey(op)).StatusCode);
        Assert.Equal(HttpStatusCode.Redirect, (await SaveKey(op, "", "claude-sonnet-5-6", "내 지시문")).StatusCode);
        var html = await Html(op, Setting);
        Assert.Contains("저장됨 · 끝자리 4f2a", html);
        Assert.Contains("내 지시문", html);
        Assert.DoesNotContain("SECRET", html);
        using (var raw = InMemoryDb.Raw(_db)) Assert.DoesNotContain("SECRET", raw.QuizAiSettings.Single().ApiKeyProtected);

        await Start(op); await Finished();
        Assert.Equal((Key, "claude-sonnet-5-6"), (_ai.Key, _ai.Model));
        Assert.StartsWith("내 지시문", _ai.System);

        await SaveKey(op, "", "claude-opus-5-6", QuizAiService.DefaultPrompt.Replace("\n", "\r\n"));   // 기본과 같으면 기본으로
        using (var raw = InMemoryDb.Raw(_db)) Assert.Null(raw.QuizAiSettings.Single().PromptText);
    }

    [Fact]
    public async Task 키나_말씀이_없으면_AI를_부르지_않고_할_일을_알려_준다()
    {
        var op = await Login();
        await Start(op);
        Assert.Contains("클로드 API 키가 아직 없어요", await Html(op, Page));
        await SaveKey(op);
        await Post(op, "/platform/quiz-ai?date=2027-01-05&handler=Start");
        Assert.Contains("말씀 구절이 없어요", await Html(op, "/platform/quiz-ai?date=2027-01-05"));
        Assert.Equal(0, _ai.Calls);
        Assert.Equal(HttpStatusCode.Redirect, (await op.GetAsync("/platform/quiz-ai?date=abc")).StatusCode);
    }

    [Fact]
    public async Task R398_그날_말씀의_개역개정_본문만_보내고_문제_10개를_보여_준다()
    {
        var op = await Ready();
        Assert.Contains("23:1 여호와는 나의 목자시니\n23:2 푸른 풀밭에 누이시며\n", _ai.User);
        Assert.Contains("- 성경 범위: 시편 23편 1~2절\n- 출제 일자: 2027-01-04\n", _ai.System);   // 지시문의 자리도 그날 값으로
        Assert.DoesNotContain("{{", _ai.System);
        Assert.DoesNotContain("범위 밖", _ai.User); Assert.DoesNotContain("앞 장", _ai.User);
        Assert.DoesNotContain("example.com", _ai.User + _ai.System);   // 개인정보는 보내지 않는다
        var html = await Html(op, Page);
        Assert.Contains("문제 10개", html);
        Assert.Equal(10, Regex.Count(html, "<b>배경</b>.*?<b>문제</b>.*?<b>4지선다</b>.*?<b>힌트</b>", RegexOptions.Singleline));   // 접지 않고 이 순서로
        Assert.Contains("10번 · 내용 확인", html);
        Assert.Matches("class=\"qai-c ok\">3\\. 다1\\s*<em>정답</em>", html);
        Assert.Equal(10, Regex.Count(html, "name=\"item\""));
    }

    [Fact]
    public async Task R398_이미_만든_문제는_다시_부르지_않고_다시_만들기_때만_부른다()
    {
        var op = await Ready();
        await Start(op); await op.GetStringAsync(Page);
        Assert.Equal(1, _ai.Calls);
        await Start(op, again: true); await Finished();
        Assert.Equal(2, _ai.Calls);
    }

    [Fact]
    public async Task R398_만드는_동안_또_눌러도_한_번만_부르고_기다리는_화면을_보여_준다()
    {
        var op = await Login();
        await SaveKey(op);
        _ai.Gate = new();
        await Start(op); await Start(op, again: true);
        Assert.Contains("만들고 있어요", await Html(op, Page));
        Assert.Contains("\"running\":true", await op.GetStringAsync(Page + "&handler=Status"));
        _ai.Gate.SetResult();
        await Finished();
        Assert.Contains("\"running\":false", await op.GetStringAsync(Page + "&handler=Status"));
        Assert.Equal(1, _ai.Calls);
    }

    [Fact]
    public async Task R398_줄에서_오래_기다린_일감도_시작한_때부터_시간을_잰다()
    {
        var op = await Login();
        await SaveKey(op);
        var queued = DateTime.UtcNow.AddMinutes(-9.9);
        int id;
        using (var raw = InMemoryDb.Raw(_db))
        {
            var d = new QuizAiDraft { ExposeDate = Day, Status = QuizAiDraft.Running, BibleRef = "x", StartedUtc = queued, RequestedByUserName = _op };
            raw.QuizAiDrafts.Add(d); raw.SaveChanges(); id = d.Id;
        }
        _ai.Gate = new();
        using var scope = _app.Services.CreateScope();
        var run = scope.ServiceProvider.GetRequiredService<QuizAiService>().RunAsync(id, queued, default);
        while (_ai.Calls == 0) await Task.Delay(10);
        Assert.True(Draft().StartedUtc > DateTime.UtcNow.AddMinutes(-1));
        await Start(op, again: true);   // 만드는 중이라 또 부르지 않는다
        _ai.Gate.SetResult(); await run;
        Assert.Equal((1, QuizAiDraft.Done), (_ai.Calls, Draft().Status));
    }

    [Fact]
    public async Task 서버가_멈춰_오래된_만들기는_실패로_보이고_다시_만들_수_있다()
    {
        var op = await Login();
        await SaveKey(op);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.QuizAiDrafts.Add(new QuizAiDraft { ExposeDate = Day, Status = QuizAiDraft.Running, BibleRef = "x", StartedUtc = DateTime.UtcNow.AddMinutes(-11), RequestedByUserName = _op });
            raw.SaveChanges();
        }
        Assert.Contains("도중에 멈췄어요", await Html(op, Page));
        await Start(op);
        Assert.Equal(QuizAiDraft.Done, (await Finished()).Status);
    }

    [Fact]
    public async Task R398_고른_문제가_바로_공개되고_퀴즈_출제로_돌아간다()
    {
        var op = await Ready();
        var r = await Post(op, Page + "&handler=Register", ("stamp", await Stamp(op)), ("item", "5"));
        Assert.Equal("/platform/content/quiz/check?month=2027-01&date=2027-01-04", r.Headers.Location!.ToString());
        using (var raw = InMemoryDb.Raw(_db))
        {
            var q = raw.DailyQuizzes.Single();
            Assert.Equal((Day, "AI 문제 6?", "배경 6", "힌트 6", ContentStatus.Published, null), (q.ExposeDate, q.Question, q.Background, q.Explanation, q.Status, q.TenantId));
            var choices = raw.DailyQuizChoices.OrderBy(c => c.SortOrder).ToList();
            Assert.Equal(["가6", "나6", "다6", "라6"], choices.Select(c => c.Text));
            Assert.Equal(choices[2].Id, q.CorrectChoiceId);
        }
        var back = Regex.Unescape(await op.GetStringAsync(r.Headers.Location));
        Assert.Contains("1월 4일 퀴즈를 등록했어요. 바로 공개됐어요.", back);
    }

    [Fact]
    public async Task R398_이미_퀴즈가_있으면_확인한_뒤에만_바꾸고_예전_퀴즈는_보관한다()
    {
        var op = await Ready();
        var stamp = await Stamp(op);
        await Post(op, Page + "&handler=Register", ("stamp", stamp), ("item", "0"));
        var ask = await Post(op, Page + "&handler=Register", ("stamp", stamp), ("item", "1"));
        Assert.EndsWith("&pick=1", ask.Headers.Location!.ToString());
        var html = await Html(op, ask.Headers.Location.ToString());
        Assert.Contains("그날 퀴즈를 바꿀까요?", html); Assert.Contains("data-ask=\"1\"", html);
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal("AI 문제 1?", raw.DailyQuizzes.Single().Question);

        await Post(op, Page + "&handler=Register", ("stamp", stamp), ("item", "1"), ("replace", "true"));
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal("AI 문제 2?", raw.DailyQuizzes.Single(q => q.IsCurrent).Question);
            Assert.Equal(ContentStatus.Archived, raw.DailyQuizzes.Single(q => !q.IsCurrent).Status);
        }
    }

    [Fact]
    public async Task 그_사이_다시_만들었거나_없는_번호면_등록하지_않는다()
    {
        var op = await Ready();
        var old = await Stamp(op);
        await Task.Delay(5);
        await Start(op, again: true); await Finished();
        await Post(op, Page + "&handler=Register", ("stamp", old), ("item", "0"));
        Assert.Contains("그 사이 문제를 다시 만들었어요", await Html(op, Page));
        await Post(op, Page + "&handler=Register", ("stamp", await Stamp(op)), ("item", "10"));
        await Post(op, Page + "&handler=Register", ("stamp", await Stamp(op)));
        using var raw = InMemoryDb.Raw(_db);
        Assert.Empty(raw.DailyQuizzes);
    }

    [Fact]
    public async Task 실패하면_이유를_보여_주고_등록된_퀴즈는_그대로다()
    {
        var op = await Login();
        await SaveKey(op);
        _ai.Error = "AI 서버가 바빠요. 잠시 뒤 다시 눌러 주세요.";
        await Start(op); await Finished();
        var html = await Html(op, Page);
        Assert.Contains("문제를 만들지 못했어요", html); Assert.Contains("AI 서버가 바빠요. 잠시 뒤 다시 눌러 주세요. 등록된 퀴즈는 그대로예요.", html);
        _ai.Error = null; _ai.Json = "{}";
        await Start(op);
        Assert.Equal(QuizAiDraft.Failed, (await Finished()).Status);
    }

    [Fact]
    public async Task 말씀이_바뀌면_예전_말씀으로_만든_문제라고_알린다()
    {
        var op = await Ready();
        using (var raw = InMemoryDb.Raw(_db)) { raw.DailyWords.Single().EndVerse = 6; raw.SaveChanges(); }
        Assert.Contains("예전 말씀(", await Html(op, Page));
    }

    [Fact]
    public void 모양이_틀린_문제는_빼고_열_개까지만_받는다()
    {
        var json = JsonSerializer.Serialize(new { items = new[] { Item(1), Item(2, correct: 5), Item(3, choices: ["가", "나", "다"]), Item(4, choices: ["가", "가", "다", "라"]), Item(5, hint: " "), Item(6) } });
        Assert.Equal(["AI 문제 1?", "AI 문제 6?"], QuizAiService.Parse(json).Select(x => x.Question));
        Assert.Equal(10, QuizAiService.Parse(Sample(13)).Count);
        foreach (var bad in new[] { "", "글", "[]", "{\"items\":null}", "{\"items\":[null]}", "{\"items\":[{}]}", "{\"items\":3}" }) Assert.Empty(QuizAiService.Parse(bad));
    }

    // ── 클로드 호출(공식 SDK) ──
    private sealed class FakeHttp(HttpStatusCode status, string body) : HttpMessageHandler, IHttpClientFactory
    {
        public string? Body, Key, Beta; public int Calls;
        public HttpClient CreateClient(string name) => new(this, false);
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage r, CancellationToken ct)
        {
            Calls++;
            Assert.Equal("https://api.anthropic.com/v1/messages", r.RequestUri!.GetLeftPart(UriPartial.Path));
            (Key, Beta, Body) = (r.Headers.Authorization!.Parameter, string.Join(",", r.Headers.GetValues("anthropic-beta")), await r.Content!.ReadAsStringAsync(ct));
            return new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, status == HttpStatusCode.OK ? "text/event-stream" : "application/json") };
        }
    }

    private static string Sse(string text, string stop)
    {
        var sb = new StringBuilder();
        void E(string type, object o) => sb.Append("event: ").Append(type).Append("\ndata: ").Append(JsonSerializer.Serialize(o)).Append("\n\n");
        E("message_start", new { type = "message_start", message = new { id = "msg_1", type = "message", role = "assistant", model = "claude-opus-5-6", content = Array.Empty<object>(), stop_reason = (string?)null, stop_sequence = (string?)null, usage = new { input_tokens = 10, output_tokens = 1 } } });
        E("content_block_start", new { type = "content_block_start", index = 0, content_block = new { type = "text", text = "" } });
        foreach (var part in new[] { text[..(text.Length / 2)], text[(text.Length / 2)..] }) E("content_block_delta", new { type = "content_block_delta", index = 0, delta = new { type = "text_delta", text = part } });
        E("content_block_stop", new { type = "content_block_stop", index = 0 });
        E("message_delta", new { type = "message_delta", delta = new { stop_reason = stop, stop_sequence = (string?)null }, usage = new { output_tokens = 77 } });
        E("message_stop", new { type = "message_stop" });
        return sb.ToString();
    }

    [Fact]
    public async Task 클로드에_정해진_모양으로_묻고_흘러온_답을_모은다()
    {
        var http = new FakeHttp(HttpStatusCode.OK, Sse(Sample(), "end_turn"));
        var r = await new ClaudeQuizAiClient(http, NullLogger<ClaudeQuizAiClient>.Instance).AskAsync(Key, "claude-opus-5-6", "지시", "본문", default);
        Assert.Equal(10, QuizAiService.Parse(r.Json).Count);
        Assert.Equal((10L, 77L), (r.InputTokens, r.OutputTokens));
        Assert.Equal(Key, http.Key);
        Assert.Contains("server-side-fallback-2026-07-01", http.Beta);
        var b = JsonDocument.Parse(http.Body!).RootElement;
        Assert.Equal("claude-opus-5-6", b.GetProperty("model").GetString());
        Assert.Equal("default", b.GetProperty("fallbacks").GetString());
        Assert.True(b.GetProperty("stream").GetBoolean());
        Assert.Equal("medium", b.GetProperty("output_config").GetProperty("effort").GetString());
        Assert.Equal("json_schema", b.GetProperty("output_config").GetProperty("format").GetProperty("type").GetString());
        Assert.Equal("지시", b.GetProperty("system").GetString());
        foreach (var no in new[] { "thinking", "temperature", "tool_choice" }) Assert.False(b.TryGetProperty(no, out _));   // 이 모델들은 받지 않는다
    }

    [Theory]
    [InlineData("refusal", "만들지 않았어요")]
    [InlineData("max_tokens", "끝까지 쓰지 못했어요")]
    public async Task 거절하거나_잘린_답은_쓰지_않는다(string stop, string says)
    {
        var http = new FakeHttp(HttpStatusCode.OK, Sse(Sample(), stop));
        var e = await Assert.ThrowsAsync<QuizAiException>(() => new ClaudeQuizAiClient(http, NullLogger<ClaudeQuizAiClient>.Instance).AskAsync(Key, "claude-opus-5-6", "지시", "본문", default));
        Assert.Contains(says, e.Message);
    }

    [Theory]
    [InlineData(401, "authentication_error", "invalid x-api-key", "API 키가 맞지 않아요")]
    [InlineData(400, "invalid_request_error", "Your credit balance is too low", "크레딧이 부족해요")]
    [InlineData(404, "not_found_error", "model", "모델을 쓸 수 없어요")]
    public async Task 오류는_쉬운_말로_바꾸고_키를_담지_않는다(int status, string type, string message, string says)
    {
        var http = new FakeHttp((HttpStatusCode)status, JsonSerializer.Serialize(new { type = "error", error = new { type, message } }));
        var e = await Assert.ThrowsAsync<QuizAiException>(() => new ClaudeQuizAiClient(http, NullLogger<ClaudeQuizAiClient>.Instance).AskAsync(Key, "claude-opus-5-6", "지시", "본문", default));
        Assert.Contains(says, e.Message);
        Assert.DoesNotContain("SECRET", e.Message);
        Assert.Equal(1, http.Calls);
    }

    [Theory]
    [InlineData(429, "rate_limit_error", "요청이 너무 많아요")]
    [InlineData(529, "overloaded_error", "AI 서버가 바빠요")]
    public async Task 바쁘면_몇_번_더_해_보고_알린다(int status, string type, string says)
    {
        var http = new FakeHttp((HttpStatusCode)status, JsonSerializer.Serialize(new { type = "error", error = new { type, message = "x" } }));
        var e = await Assert.ThrowsAsync<QuizAiException>(() => new ClaudeQuizAiClient(http, NullLogger<ClaudeQuizAiClient>.Instance).AskAsync(Key, "claude-opus-5-6", "지시", "본문", default));
        Assert.Contains(says, e.Message);
        Assert.True(http.Calls > 1);
    }

    [Fact]
    public async Task 퀴즈_출제_화면에_AI_출제_단추와_설정이_있고_옛_기호_글자가_없다()
    {
        var js = await (await Login()).GetStringAsync("/js/content-check.js");
        Assert.Contains("AI 출제</button>", js); Assert.Contains("/platform/quiz-ai/setting?back=", js);
        foreach (var bad in new[] { "✓", "✕", "⚙", "①" }) Assert.DoesNotContain(bad, js);
        Assert.Contains("AI 출제 설정", await Html(await Login(), Setting));
    }

    private static readonly string Mockup = JsonSerializer.Serialize(new { items = new (string T, string V, string Q, string A)[]
    {
        ("비유 이해", "1", "시편 23편에서 여호와를 누구에 비유했나요?", "목자"), ("내용 확인", "1", "목자이신 하나님이 함께하시니 나에게 무엇이 없다고 했나요?", "부족함"),
        ("행동 내용", "2", "하나님이 나를 누이시는 곳은 어디인가요?", "푸른 풀밭"), ("행동 내용", "2", "하나님은 나를 어떤 물 가로 인도하시나요?", "쉴 만한 물 가"),
        ("빈칸 암송", "3", "「내 ____을 소생시키시고」 빈칸에 들어갈 말은?", "영혼"), ("약속", "4", "어두운 골짜기로 다녀도 두려워하지 않는 까닭은 무엇인가요?", "주께서 나와 함께하셔서"),
        ("비유 이해", "4", "나를 안위하시는 주의 물건 두 가지는 무엇인가요?", "지팡이와 막대기"), ("표현 찾기", "5", "원수의 눈앞에서 주께서 차려 주신 것은 무엇인가요?", "상"),
        ("약속", "6", "평생에 나를 따르는 것은 무엇인가요?", "선하심과 인자하심"), ("상황 적용", "4", "무서운 일이 생겼을 때 이 말씀처럼 할 일은 무엇인가요?", "함께하시는 하나님을 믿고 기도하기"),
    }.Select(x => new { type = x.T, verse = $"시편 23편 {x.V}절", question = x.Q, choices = new[] { "길을 잘 알아서", "친구가 많아서", x.A, "힘이 아주 세서" }, correctNumber = 3,
        background = "다윗은 어릴 때 양을 돌보는 목자였어요. 양을 지키던 때를 떠올리며 하나님이 자기를 돌보신다고 노래했어요. 골짜기처럼 무서운 곳을 지날 때도 마음이 든든했대요.",
        hint = "다윗의 곁에 누가 계셨는지 떠올려 보세요. 시편 23편 4절을 읽어 보세요." }) });

    /// <summary>시안과 견줄 화면 HTML 저장(CB_SCREENS_DIR 이 있을 때만).</summary>
    [Fact]
    public async Task 화면을_저장한다()
    {
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not { Length: > 0 } dir) return;
        async Task Save(HttpClient c, string url, string name) => await File.WriteAllTextAsync(Path.Combine(dir, name + ".html"), await c.GetStringAsync(url));
        const string check = "/platform/content/quiz/check?month=2027-01&date=2027-01-04";
        var op = await Login();
        await Save(op, Page, "ai-0-키없음"); await Save(op, Setting, "ai-7-설정-처음"); await Save(op, check, "ai-1-퀴즈출제");
        await SaveKey(op); await Save(op, Setting, "ai-7-설정");
        _ai.Error = "AI 서버가 바빠요. 잠시 뒤 다시 눌러 주세요.";
        await Start(op); await Finished(); await Save(op, Page, "ai-6-실패");
        (_ai.Error, _ai.Gate, _ai.Json) = (null, new(), Mockup);
        await Start(op); await Save(op, Page, "ai-2-만드는중");
        _ai.Gate.SetResult(); await Finished(); await Save(op, Page, "ai-3-목록");
        var r = await Post(op, Page + "&handler=Register", ("stamp", await Stamp(op)), ("item", "0"));
        await Save(op, r.Headers.Location!.ToString(), "ai-5-등록뒤"); await Save(op, Page + "&pick=5", "ai-4-바꾸기");
    }

    [Fact]
    public async Task 설정에서_돌아갈_주소는_이_사이트_퀴즈_화면만_받는다()
    {
        var op = await Login();
        Assert.Contains("class=\"qai-back\" href=\"/platform/content/quiz/check\"", await Html(op, Setting + "?back=https://evil.example"));
        Assert.Contains("class=\"qai-back\" href=\"" + Page + "\"", await Html(op, Setting + "?back=" + Uri.EscapeDataString(Page)));
    }
}
