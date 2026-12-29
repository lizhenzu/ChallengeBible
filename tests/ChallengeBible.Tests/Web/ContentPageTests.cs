using System.Net;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>공용 콘텐츠 화면(확정 시안 platform-content, ADR 0088): 목록 자료와 실제 화면(Edge headless). 저장 규칙은 ContentAdminServiceTests.</summary>
public partial class ContentPageTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public ContentPageTests(WebApplicationFactory<Program> app) => _app = app.WithWebHostBuilder(b => b.ConfigureTestServices(s =>
    {
        s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
        s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        s.RemoveAll<TimeProvider>();
        s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
    }));

    private static DailyWord W(int day, string status = ContentStatus.Published, string title = "제목") => new()
    {
        ExposeDate = new DateOnly(2027, 1, day), BookId = 43, StartChapter = 3, StartVerse = 1, EndChapter = 3, EndVerse = 16,
        Title = title, Summary = "이야기", Status = status,
    };

    private void Seed(params DailyWord[] words)
    {
        using var raw = InMemoryDb.Raw(_db);
        foreach (var w in words) { w.CreatedByUserName = raw.Users.First().Id; raw.DailyWords.Add(w); }
        raw.SaveChanges();
    }

    [Fact]
    public async Task 목록에_성경_범위가_함께_나온다()
    {
        var op = InMemoryDb.SeedAccount(_db, "operator", "운영자");
        using (var raw = InMemoryDb.Raw(_db)) { InMemoryDb.AddRole(_db, raw.Users.Single().Id, IdentityRoles.SuperAdmin); raw.SaveChanges(); }
        Seed(W(5));
        var svc = new ContentAdminService(new InMemorySystemDb(_db), FixedTime.SeoulMorning());
        var month = await svc.MonthAsync(op.UserName!, ContentKind.Word, 2027, 1);
        Assert.Equal("요한복음 3장 1~16절", month[4].Sub);
        Assert.Null(month[3].Sub);
        Assert.All(await svc.MonthAsync(op.UserName!, ContentKind.Quiz, 2027, 1), d => Assert.Null(d.Sub));
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Operator()
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var html = await c.GetStringAsync("/account/signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value,
            ["DisplayName"] = "운영자", ["Email"] = "operator@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        using (var raw = InMemoryDb.Raw(_db)) { InMemoryDb.AddRole(_db, raw.Users.Single(a => a.Email == "operator@example.com").Id, IdentityRoles.SuperAdmin); raw.SaveChanges(); }
        var lh = await c.GetStringAsync("/account/login");
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(lh).Groups[1].Value, ["Email"] = "operator@example.com", ["Password"] = "1234",
        }));
        return c;
    }

    private async Task Run(HttpClient op, string url, string checks)
    {
        var res = await op.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal("OK", await EdgePage.RunAsync(EdgePage.Inline(await res.Content.ReadAsStringAsync(), "content-list.js", Helpers + checks + Finish)));
    }

    private const string Helpers = """
        var fails = [];
        window.addEventListener('error', function (e) { fetch('/result', { method: 'POST', body: 'script error: ' + e.message }); });
        function eq(name, got, want) { if (String(got) !== String(want)) fails.push(name + ': ' + got + ' != ' + want); }
        var q = function (s) { return document.querySelector(s); };
        var qa = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
        var shown = function (el) { return !!el && el.getClientRects().length > 0; };
        // 휴대폰 폭(360px)에서 내용이 오른쪽으로 넘치지 않는지 본다
        document.documentElement.style.width = '360px';
        // 날짜 띠(.cp-strip)는 옆으로 밀어 보는 칸이라 그 안의 날짜는 빼고, 띠 상자 자체는 센다(2026-11-17 시안 A)
        var overflow = function () { return qa('.cp *').filter(function (e) { return shown(e) && e.getBoundingClientRect().right > 361 && !(e.parentElement && e.parentElement.closest('.cp-strip')); }).length; };

        """;

    private const string Finish = "\nfetch('/result', { method: 'POST', body: fails.length ? fails.join('\\n') : 'OK' });";

    [Fact]
    public async Task 휴대폰_목록은_편집_칸_없이_나오고_거르기와_초안_고르기가_된다()
    {
        if (!EdgePage.Available) return;
        var op = await Operator();
        // 초안 고르기는 퀴즈에만 있다(말씀은 ADR 0161 로 초안이 없다)
        using (var raw = InMemoryDb.Raw(_db))
        {
            foreach (var (day, status, question) in new[] { (1, ContentStatus.Published, "문제"), (2, ContentStatus.Draft, "문제"), (3, ContentStatus.Draft, "문제"), (5, ContentStatus.Published, "<b>태그</b>") })
                raw.DailyQuizzes.Add(new DailyQuiz { ExposeDate = new DateOnly(2027, 1, day), Status = status, Question = question, Format = QuizFormat.Text, CreatedUtc = DateTime.UtcNow, CreatedByUserName = "operator" });
            raw.SaveChanges();
        }
        await Run(op, "/platform/content/quiz?month=2027-01", """
            eq('edit hidden', shown(q('.cp-edit')), false);
            eq('list shown', shown(q('.cp-rows')), true);
            eq('rows', qa('.cp-rows li').length, 31);
            eq('strip', qa('.cp-strip a').length, 31);
            eq('strip draft dot', q('.cp-strip a[data-status="Draft"]').textContent.indexOf('2') === 0, true);
            eq('strip today', q('.cp-strip a.today').textContent.indexOf('5') === 0, true);
            eq('overflow', overflow(), 0);
            eq('list not capped', getComputedStyle(q('.cp-rows')).maxHeight, 'none');
            eq('checkboxes only on drafts', qa('.cp-cb input').length, 2);
            eq('row checkbox', !!q('#d-2027-01-02 .cp-cb input'), true);
            eq('published no checkbox', !!q('#d-2027-01-01 .cp-cb input'), false);
            eq('title is text', q('#d-2027-01-05 .tx').textContent, '<b>태그</b>');
            eq('today', !!q('#d-2027-01-05 .cp-today'), true);
            eq('sunday', q('#d-2027-01-03 .d').classList.contains('sun'), true);
            eq('empty text', q('#d-2027-01-04 .tx').textContent, '비어 있어요 · 눌러서 입력');
            eq('touch height', q('.cp-rows a').getBoundingClientRect().height >= 44, true);

            var bulk = q('#cpBulk');
            eq('bulk hidden', shown(bulk), false);
            q('#d-2027-01-02 .cp-cb input').click();
            eq('bulk shown', shown(bulk), true);
            eq('bulk count', bulk.textContent.trim(), '고른 초안 1개 공개');
            q('#d-2027-01-03 .cp-cb input').click();
            eq('bulk count 2', bulk.textContent.trim(), '고른 초안 2개 공개');

            q('.cp-chips button[data-f="Draft"]').click();
            eq('draft rows', qa('.cp-rows li').filter(shown).length, 2);
            eq('pressed', q('.cp-chips button[data-f="Draft"]').getAttribute('aria-pressed'), 'true');
            q('.cp-chips button[data-f="None"]').click();
            eq('none rows', qa('.cp-rows li').filter(shown).length, 27);
            q('.cp-chips button[data-f=""]').click();
            eq('all rows', qa('.cp-rows li').filter(shown).length, 31);
            """);
    }

    [Fact]
    public async Task 휴대폰_말씀_편집은_날짜_띠와_함께_나오고_목록은_칩을_누를_때만_펼친다()
    {
        if (!EdgePage.Available) return;
        var op = await Operator();
        Seed(W(5));
        await Run(op, "/platform/content/word?month=2027-01&date=2027-01-31", """
            eq('list hidden', shown(q('.cp-rows')), false);
            eq('head shown', shown(q('.cp-title')), true);   // 위 탭은 ADR 0165 로 없앴다
            eq('strip shown', shown(q('.cp-strip')), true);
            eq('strip picked', q('.cp-strip a.on').getAttribute('href'), '/platform/content/word?month=2027-01&date=2027-01-31');
            eq('edit shown', shown(q('.cp-edit')), true);
            eq('overflow', overflow(), 0);
            eq('dock sticky', getComputedStyle(q('.cp-form .cp-dock')).position, 'sticky');
            eq('word save only', qa('.cp-form .cp-dock button').length, 1);
            eq('no back link', !!q('.cp-ehead .back'), false);
            var arrows = qa('.cp-ehead a.ar');
            eq('prev', arrows[0].getAttribute('href'), '/platform/content/word?month=2027-01&date=2027-01-30');
            eq('next crosses month', arrows[1].getAttribute('href'), '/platform/content/word?month=2027-02&date=2027-02-01');
            q('[data-cp-r="sc"]').value = 3; q('[data-cp-r="sv"]').value = 1; q('[data-cp-r="ec"]').value = 3; q('[data-cp-r="ev"]').value = 16;
            q('#bk').value = '43';
            q('[data-cp-r="ev"]').dispatchEvent(new Event('input'));
            eq('preview', q('[data-cp-prev]').textContent, '요한복음 3장 1~16절');
            q('#s').value = '하나. 둘. 셋.'; q('#s').dispatchEvent(new Event('input'));
            eq('count', q('[data-cp-count-out]').textContent, '3문장 · 7자');
            q('.cp-chips button[data-f="Published"]').click();
            eq('list opens on chip', shown(q('.cp-rows')), true);
            eq('published rows', qa('.cp-rows li').filter(shown).length, 1);
            q('.cp-chips button[data-f=""]').click();
            eq('list closes on all', shown(q('.cp-rows')), false);
            """);
    }

    [Fact]
    public async Task 말씀은_저장_버튼_하나다()
    {
        if (!EdgePage.Available) return;
        var op = await Operator();
        Seed(W(5));
        await Run(op, "/platform/content/word?month=2027-01&date=2027-01-05", """
            eq('one button', qa('.cp-form .cp-dock button').length, 1);
            eq('label', q('.cp-form .cp-dock button').textContent, '저장');
            eq('preview', q('[data-cp-prev]').textContent, '요한복음 3장 1~16절');
            """);
    }

    [Fact]
    public async Task 퀴즈_편집은_답_형식에_맞는_칸만_보인다()
    {
        if (!EdgePage.Available) return;
        var op = await Operator();
        await Run(op, "/platform/content/quiz?month=2027-01&date=2027-01-05", """
            var choice = q('[data-cp-for="Choice"]'), text = q('[data-cp-for="Text"]');
            eq('choice shown', shown(choice), true);
            eq('text hidden', shown(text), false);
            eq('overflow', overflow(), 0);
            eq('four choices', qa('.cp-opt').length, 4);
            q('input[data-cp-format][value="Text"]').click();
            eq('choice hidden', shown(choice), false);
            eq('text shown', shown(text), true);
            q('input[data-cp-format][value="Choice"]').click();
            q('.cp-opt input[type=radio]').click();
            eq('picked green', getComputedStyle(qa('.cp-opt')[0]).backgroundColor !== getComputedStyle(qa('.cp-opt')[1]).backgroundColor, true);
            eq('no other day', qa('.cp-strip, .cp-mon, .cp-chips, .ar').length, 0);
            eq('hint label', q('label[for="ex"]').textContent.indexOf('힌트') === 0, true);
            """);
    }

    [Fact]
    public async Task R399_기도_입력은_31칸_달력이고_고르면_아래에서_넣고_고친다()
    {
        var op = await Operator();
        var html = await op.GetStringAsync("/platform/content/prayer?month=2027-02");
        Assert.Equal(31, Count(html, "class=\"slc-cell"));   // 2월에도 1 ~ 31일이 모두 있다
        Assert.Contains("href=\"/platform/content/prayer?month=2027-02&amp;no=31\"", html);
        Assert.Contains("href=\"/platform/content/prayer\" aria-current=\"page\"", html);
        Assert.DoesNotContain("cp-tabs", html);
        Assert.Contains("/js/slot-cal", html);   // 칩 · 달 이동 스크립트
        Assert.DoesNotContain("name=\"Input.TraitName\"", html);

        // 없는 날은 바로 입력칸(초안 저장 · 공개)
        html = await op.GetStringAsync("/platform/content/prayer?month=2027-02&no=24");
        Assert.Contains("name=\"Input.TraitName\"", html);
        Assert.Contains("초안으로 저장", html);

        var res = await Save(op, "/platform/content/prayer?month=2027-02&no=24", publish: true, new()
        {
            ["Input.Book"] = "48", ["Input.StartChapter"] = "5", ["Input.StartVerse"] = "22", ["Input.EndChapter"] = "5", ["Input.EndVerse"] = "23",
            ["Input.TraitName"] = "온유", ["Input.TraitNameEn"] = "Gentleness", ["Input.Paragraphs"] = "{이름}의 첫 줄\n\n둘째 줄", ["Input.OwnPrayer"] = "제 첫 줄\n제 둘째 줄",
        });
        Assert.Equal("/platform/content/prayer?month=2027-02&no=24&ok=published", res.Headers.Location!.OriginalString);
        // 공개된 것은 보기 → [수정]을 눌러야 입력칸
        html = await op.GetStringAsync(res.Headers.Location!.OriginalString);
        Assert.Contains("내가 드리는 기도", html);
        using (var raw = InMemoryDb.Raw(_db))   // 한 판 = 문단 하나, 줄바꿈 · 빈 줄 그대로(R-401)
        {
            var saved = System.Text.Json.JsonSerializer.Deserialize<List<string>>(raw.DailyPrayers.IgnoreQueryFilters().Single().Paragraphs)!;
            Assert.Equal(["{이름}의 첫 줄\n\n둘째 줄", "제 첫 줄\n제 둘째 줄"], saved);
            Assert.Equal([saved[0]], ChallengeBible.Web.Pages.Mission.PrayerModel.Shown(saved));
        }
        // 예전 줄 단위 저장: 공개본의 성품 이름만 고치면 새 개정도 문단 모양 그대로
        const string old = "[\"하나님,\",\"{이름} 기도\",\"제 기도\"]";
        using (var raw = InMemoryDb.Raw(_db))
        {
            var row = raw.DailyPrayers.IgnoreQueryFilters().Single();
            row.Paragraphs = old;
            raw.Update(row);
            raw.SaveChanges();
        }
        await Save(op, "/platform/content/prayer?month=2027-02&no=24", true, new()
        {
            ["Input.Book"] = "20", ["Input.StartChapter"] = "3", ["Input.StartVerse"] = "5", ["Input.EndChapter"] = "3", ["Input.EndVerse"] = "6",
            ["Input.TraitName"] = "고친 이름", ["Input.Paragraphs"] = "하나님,\r\n\r\n{이름} 기도\r\n\r\n제 기도",
        });
        using (var raw = InMemoryDb.Raw(_db))
            Assert.Equal(old, raw.DailyPrayers.IgnoreQueryFilters().Single(p => p.IsCurrent && p.TraitName == "고친 이름").Paragraphs);
        Assert.DoesNotContain("name=\"Input.TraitName\"", html);
        html = await op.GetStringAsync("/platform/content/prayer?month=2027-02&no=24&edit=true");
        Assert.Contains("name=\"Input.TraitName\"", html);
        Assert.Contains("고친 내용 공개", html);
        Assert.DoesNotContain("초안으로 저장", html);
    }

    [Fact]
    public async Task R399_암송_입력은_주_줄_달력이고_번호만_온_주소는_그_주의_달을_보여_준다()
    {
        var op = await Operator();
        var html = await op.GetStringAsync("/platform/content/recite?month=2027-01&no=2");
        Assert.Contains("href=\"/platform/content/recite?month=2027-01&amp;no=1\"", html);
        Assert.Contains("href=\"/platform/content/recite?month=2027-01&amp;no=55\"", html);   // 여유분 53 ~ 55주
        Assert.Contains("<h2>2주 암송</h2>", html);
        Assert.Contains("1월 10일부터 1월 16일까지", System.Net.WebUtility.HtmlDecode(html));

        // 할 일 목록처럼 번호만 온 주소: 올해 그 주가 있는 달
        var start = ChallengeBible.Domain.Time.Week.NthOfYear(2027, 30, DayOfWeek.Sunday).Start;
        html = await op.GetStringAsync("/platform/content/recite?no=30");
        Assert.Matches("name=\"month\" value=\"\\d{4}-\\d{2}\"", html);
        Assert.Contains("<h2>30주 암송</h2>", html);
    }

    [Fact]
    public async Task R399_메뉴는_공용_콘텐츠와_퀴즈_넣기가_없고_예전_주소는_말씀_입력으로_간다()
    {
        var op = await Operator();
        var html = await op.GetStringAsync("/platform/content/quiz?month=2027-01&date=2027-01-05");
        Assert.Contains("href=\"/platform/content/quiz/check\" aria-current=\"page\"", html);
        Assert.Contains("href=\"/platform/content/recite\"", html);
        Assert.DoesNotContain("공용 콘텐츠", html);
        Assert.DoesNotContain("quiz-input", html);
        var res = await op.GetAsync("/platform/content");
        Assert.Equal("/platform/content/word/check", res.Headers.Location!.OriginalString);
        Assert.Equal(HttpStatusCode.NotFound, (await op.GetAsync("/platform/quiz-input")).StatusCode);
    }

    [Fact]   // R-403: 고른 날짜만 — 다른 날로 옮기는 장치 없이, 입력 점검 달력으로 돌아간다
    public async Task R403_퀴즈_수정은_고른_날짜만_고친다()
    {
        var op = await Operator();
        var html = await op.GetStringAsync("/platform/content/quiz?month=2027-01&date=2027-01-05");
        Assert.Contains("class=\"qzed-back\" href=\"/platform/content/quiz/check?month=2027-01&amp;date=2027-01-05\"", html);
        Assert.DoesNotContain("cp-strip", html);
        Assert.DoesNotContain("cp-mon", html);
        Assert.DoesNotContain("cp-chips", html);
        Assert.Contains("name=\"Input.Explanation\"", html);
        Assert.Contains("초안으로 저장", html);
    }

    private static int Count(string s, string part) => s.Split(part).Length - 1;

    private static async Task<HttpResponseMessage> Save(HttpClient op, string url, bool publish, Dictionary<string, string> fields)
    {
        var page = await op.GetStringAsync(url);
        fields["__RequestVerificationToken"] = System.Text.RegularExpressions.Regex.Match(page, "name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"").Groups[1].Value;
        fields["publish"] = publish ? "true" : "false";
        return await op.PostAsync(url + "&handler=Save", new FormUrlEncodedContent(fields));
    }
}
