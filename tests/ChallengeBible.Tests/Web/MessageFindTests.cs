using System.Net;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 쪽지 받는 사람 고르기(쪽지 시안 2026-11-30 · ADR 0150): R-376 사람 조회 가림(서버에서, 보는 사람 · 같은 부서에 따라),
/// R-377 이름 찾기(2글자 이상 · 모든 부서) · 부서 명단(내 부서, 플랫폼 관리자는 아무 부서).
/// </summary>
public partial class MessageTests
{
    private void Card(string key, Tenant t, string phone, byte m, byte d)
    {
        using var raw = InMemoryDb.Raw(_db);
        var id = raw.Users.Single(u => u.UserName == _u[key]).Id;
        var p = raw.People.IgnoreQueryFilters().FirstOrDefault(x => x.UserId == id && x.TenantId == t.Id);
        if (p is null) { p = new Person { TenantId = t.Id, Name = key, UserId = id }; raw.People.Add(p); }
        (p.Phone1, p.BirthMonth, p.BirthDay) = (phone, m, d);
        raw.SaveChanges();
    }

    private void Cards()
    {
        Card("eunhye", _kids, "010-2345-6789", 3, 14);
        Card("cheolsu", _kids, "01087654321", 7, 2);
        Card("minji", _elem, "010-3344-1122", 11, 5);
    }

    private async Task<T> Svc<T>(Func<MessageService, Task<T>> f)
    {
        using var scope = _app.Services.CreateScope();
        return await f(scope.ServiceProvider.GetRequiredService<MessageService>());
    }

    [Fact]
    public async Task R376_가림은_보는_사람과_같은_부서에_따라_서버에서()
    {
        Cards();
        // 플랫폼 관리자 → 모든 사람 전체 번호 · 생일
        var sa = await Svc(s => s.FindAsync("superadmin", "박민"));
        Assert.Equal(("010-3344-1122", "11월 5일", "초등부", "학생"), (sa.Single().Phone, sa.Single().Birthday, sa.Single().Dept, sa.Single().Role));

        // 교사 → 같은 부서 전체 · 생일 / 다른 부서 끝 4자리만
        var t1 = (await Svc(s => s.FindAsync(_u["eunhye"], "김철"))).Single();
        Assert.Equal(("010-8765-4321", "7월 2일"), (t1.Phone, t1.Birthday));
        var t2 = (await Svc(s => s.FindAsync(_u["eunhye"], "박민"))).Single();
        Assert.Equal(("****-1122", (string?)null), (t2.Phone, t2.Birthday));

        // 학생 → 같은 부서 끝 4자리 · 생일 / 다른 부서 끝 4자리만
        var s1 = (await Svc(s => s.FindAsync(_u["cheolsu"], "이은"))).Single();
        Assert.Equal(("****-6789", "3월 14일", "교사", "유년부"), (s1.Phone, s1.Birthday, s1.Role, s1.Dept));
        var s2 = (await Svc(s => s.FindAsync(_u["cheolsu"], "박민"))).Single();
        Assert.Equal(("****-1122", (string?)null), (s2.Phone, s2.Birthday));

        // 플랫폼 관리자 계정은 번호 · 생일 없음
        var boss = (await Svc(s => s.FindAsync(_u["cheolsu"], "운영"))).Single();
        Assert.Equal((MessageService.PlatformName, (string?)null, (string?)null), (boss.Role, boss.Phone, boss.Birthday));

        // ③ 받는 사람 카드: 이름 · 역할 · 부서만
        var pk = await Svc(s => s.PickedAsync(_u["cheolsu"], _u["eunhye"]));
        Assert.Equal(("이은혜", "교사", "유년부", (string?)null, (string?)null), (pk!.Name, pk.Role, pk.Dept, pk.Phone, pk.Birthday));

        Assert.Equal(("010-2345-6789", "02-123-4567", "****-5678", (string?)null), (MessageService.FullPhone("01023456789"), MessageService.FullPhone("021234567"), MessageService.Last4("010 1234 5678"), MessageService.Last4("12")));
    }

    [Fact]
    public async Task R377_이름_찾기는_2글자부터_모든_부서_명단은_내_부서만()
    {
        Cards();
        Assert.Empty(await Svc(s => s.FindAsync(_u["cheolsu"], "박")));   // 1글자는 찾지 않는다
        Assert.Single(await Svc(s => s.FindAsync(_u["cheolsu"], "박 민")));   // 다른 부서도 찾는다(띄어쓰기 무시)
        Assert.Empty(await Svc(s => s.FindAsync(_u["cheolsu"], "김철")));   // 나는 빠진다

        var mine = await Svc(s => s.RosterAsync(_u["cheolsu"], null));
        Assert.Equal((_kids.Id, "유년부"), (mine!.Value.Id, mine.Value.Name));
        Assert.Equal(["이은혜"], mine.Value.People.Select(p => p.Name));   // 나는 빠지고 다른 부서 사람은 없다
        Assert.Null(await Svc(s => s.RosterAsync(_u["cheolsu"], _elem.Id)));   // 남의 부서 명단은 못 본다
        var elem = await Svc(s => s.RosterAsync("superadmin", _elem.Id));
        Assert.Equal(["박민지"], elem!.Value.People.Select(p => p.Name));   // 플랫폼 관리자는 아무 부서
        Assert.Equal(["유년부"], (await Svc(s => s.RosterDeptsAsync(_u["cheolsu"]))).Select(d => d.Name));
        Assert.Equal(2, (await Svc(s => s.RosterDeptsAsync("superadmin"))).Count);
    }

    [Fact]
    public async Task R377_쓰기_화면은_학생도_개인쪽지_찾기_고르기_보내기_가린_값만_내려간다()
    {
        Cards();
        var cs = await Login("cheolsu@example.com");
        var page = await cs.GetStringAsync("/messages/write");
        Assert.Contains("이름 찾기", page);
        Assert.Contains("부서 명단", page);
        Assert.Contains("2글자 이상 입력하면 2초 뒤 자동으로 찾아요", page);   // 1글자 안내
        Assert.DoesNotContain("name=\"Body\"", page);   // 받는 사람을 고르기 전에는 내용 칸이 없다

        // 이름 찾기(자동 검색이 부르는 조각): 다른 부서 사람은 끝 4자리만, 번호 전체 · 아이디는 없다
        var found = System.Net.WebUtility.HtmlDecode(await cs.GetStringAsync("/messages/write?handler=Find&q=" + Uri.EscapeDataString("박민")));
        Assert.Contains("「박민」 결과 1명 · 모든 부서에서 찾았어요", found);
        Assert.Contains("초등부 · ****-1122", found);
        Assert.DoesNotContain("010-3344-1122", found);
        Assert.DoesNotContain("생일", found);
        var none = await cs.GetStringAsync("/messages/write?handler=Find&q=" + Uri.EscapeDataString("홍길"));
        Assert.Contains("모든 부서에서 찾았지만 없어요.", none);
        Assert.Contains("부서 명단에서 고르기", none);

        // 부서 명단: 내 부서만, 같은 부서 교사는 끝 4자리 · 생일
        var roster = System.Net.WebUtility.HtmlDecode(await cs.GetStringAsync("/messages/write?Tab=list"));
        Assert.Contains("유년부 · 1명 (가나다순)", roster);
        Assert.Contains("유년부 · ****-6789 · 생일 3월 14일", roster);
        Assert.DoesNotContain("박민지", roster);

        // 고르기 → 이름 · 역할 · 부서만, 전화 · 생일 없음 → 보내기
        var picked = System.Net.WebUtility.HtmlDecode(await (await Post(cs, "/messages/write", "/messages/write?handler=Pick", new() { ["pick"] = _u["minji"] })).Content.ReadAsStringAsync());
        Assert.Contains("박민지", picked);
        Assert.DoesNotContain("1122", picked);
        Assert.Contains("name=\"Body\"", picked);
        Assert.Contains("<form method=\"post\" action=\"/messages/write\"", picked);   // 고른 뒤 보내기가 handler=Pick 으로 다시 가지 않게
        Assert.DoesNotContain("data-mt-wait", picked);   // 진행 동그라미는 이름 칸 오른쪽 끝 하나뿐
        var empty = await Post(cs, "/messages/write", "/messages/write", new() { ["To"] = _u["minji"], ["Body"] = "  " });
        Assert.Contains("내용을 써 주세요", await empty.Content.ReadAsStringAsync());   // ⑥ 내용 비어 있음
        var ok = await Post(cs, "/messages/write", "/messages/write", new() { ["To"] = _u["minji"], ["Body"] = "안녕하세요" });
        Assert.Equal(HttpStatusCode.Redirect, ok.StatusCode);
        var done = System.Net.WebUtility.HtmlDecode(await cs.GetStringAsync("/messages/write?done=true"));
        Assert.Contains("박민지(학생)에게 쪽지를 보냈어요.", done);   // ⑥ 보냈어요
        Assert.Contains("박민지에게 또 보내기", done);   // 방금 그 사람에게 또
        Assert.Contains("다른 사람에게 보내기", done);   // 아예 다른 사람에게
        Assert.DoesNotContain("하나 더 보내기", done);   // 헷갈리는 말은 쓰지 않는다
    }

    [Fact]
    public async Task R377_플랫폼_관리자_단체쪽지는_체크한_부서에만_하나도_안_고르면_보내지_않는다()
    {
        var sa = await Login("superadmin@example.com");
        var g = System.Net.WebUtility.HtmlDecode(await sa.GetStringAsync("/messages/write?Mode=group"));
        Assert.Contains("받는 부서 고르기", g);
        Assert.Contains("체크한 부서에만 보내요", g);
        Assert.Contains("전체 선택", g);
        Assert.Contains("부서를 하나 이상 골라 주세요", g);
        var bad = await Post(sa, "/messages/write?Mode=group", "/messages/write", new() { ["Mode"] = "group", ["Body"] = "아무에게도" });
        Assert.NotEqual(HttpStatusCode.Redirect, bad.StatusCode);
        using (var raw = InMemoryDb.Raw(_db)) Assert.Empty(raw.Messages);
        var ok = await Post(sa, "/messages/write?Mode=group", "/messages/write", new() { ["Mode"] = "group", ["Body"] = "유년부에만", ["Tids"] = _kids.Id.ToString() });
        Assert.Equal(HttpStatusCode.Redirect, ok.StatusCode);
        using var raw2 = InMemoryDb.Raw(_db);
        Assert.Equal(_kids.Id, raw2.MessageTargets.Single().TenantId);
        // 인원 안내 조각
        Assert.Contains("\"n\":2", (await sa.GetStringAsync($"/messages/write?handler=Count&tids={_kids.Id}")).Replace(" ", ""));
    }

    [Fact]
    public async Task 쪽지_화면은_머리띠_위에_흰_여백이_없다()
    {
        var css = await _app.CreateClient().GetStringAsync("/css/msg-new.css");
        Assert.Contains("body:has(.mtw) { background: #EDF7F5; padding-top: 0; }", css);   // 공용 body 위쪽 안전 여백을 없앤다
        Assert.DoesNotContain("<div class=\"mt\">", await (await Login("cheolsu@example.com")).GetStringAsync("/messages"));   // 공용 .mt { margin-top: 8px } 와 이름이 겹치면 머리띠 위에 8px 흰 띠가 생긴다
        Assert.Contains(":where(.mtw) a { color: inherit; text-decoration: none; }", css);   // 링크 버튼 글자색이 기본값에 덮이지 않게
        Assert.Contains(".mt-bar { background: var(--mt-pri); color: #fff; padding-top: env(safe-area-inset-top, 0px); }", css);   // 머리띠가 그 자리를 채운다
    }

    /// <summary>화면 확인용(CB_SCREENS_DIR 이 있을 때만): 쪽지 화면 HTML 저장 — 폰 크기로 그려 눈으로 확인한다.</summary>
    [Fact]
    public async Task 화면_저장_쪽지()
    {
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is null) return;
        Cards();
        var cs = await Login("cheolsu@example.com");
        await Dm(_u["minji"], _u["cheolsu"], "민지가 보낸 쪽지예요");
        await ScreenDump.Write(await cs.GetStringAsync("/messages"), "70-쪽지함");
        await ScreenDump.Write(await cs.GetStringAsync("/messages/write"), "71-쪽지쓰기");
        await Dm(_u["cheolsu"], _u["minji"], "안 읽힌 개인쪽지");
        await Dm(_u["cheolsu"], _u["eunhye"], "읽힌 개인쪽지");
        await (await Login("eunhye@example.com")).GetStringAsync("/messages");
        long rid; using (var raw = InMemoryDb.Raw(_db)) rid = raw.Messages.Single(m => m.Body == "읽힌 개인쪽지").Id;
        await (await Login("eunhye@example.com")).GetStringAsync($"/messages/{rid}");
        await ScreenDump.Write(await cs.GetStringAsync("/messages?box=sent"), "72-보낸쪽지함");
        await ScreenDump.Write(await cs.GetStringAsync($"/messages/{rid}"), "73-보낸읽기-읽힘");
        await Post(cs, "/messages/write", "/messages/write", new() { ["To"] = _u["minji"], ["Body"] = "보냈어요 화면 점검" });
        await ScreenDump.Write(await cs.GetStringAsync("/messages/write?done=true"), "74-보냈어요");
    }

    [Fact]
    public async Task R378_보내기_취소는_개인쪽지도_안_읽었을_때만_읽었으면_버튼은_꺼진다_단체쪽지는_읽음과_상관없이()
    {
        await Dm(_u["cheolsu"], _u["minji"], "취소할 개인쪽지");
        long id; using (var raw = InMemoryDb.Raw(_db)) id = raw.Messages.Single().Id;
        var cs = await Login("cheolsu@example.com");
        var mj = await Login("minji@example.com");

        // 안 읽음: 보낸 사람 화면에 켜진 [보내기 취소] + 설명, 받은 사람에게는 취소 버튼이 없다
        var mine = await cs.GetStringAsync($"/messages/{id}");
        Assert.Contains($"href=\"/messages/{id}?ask=cancel\">보내기 취소</a>", mine);
        Assert.Contains("나만 삭제 = 내 쪽지함에서만 지워져요 · 보내기 취소 = 받는 사람 쪽지함에서도 사라져요", mine);
        Assert.Contains("받는 사람 쪽지함에서 사라져요. 상대가 아직 읽지 않았을 때만 취소돼요.", await cs.GetStringAsync($"/messages/{id}?ask=cancel"));
        Assert.Equal(MsgError.NotAllowed, await Svc(s => s.CancelAsync(_u["minji"], id)));   // 받은 사람은 취소할 수 없다
        Assert.Equal(1, await Svc(s => s.UnreadAsync(_u["minji"])));

        // 취소: 받은 사람 쪽지함 · 안 읽은 수에서 사라진다
        Assert.Equal(MsgError.None, await Svc(s => s.CancelAsync(_u["cheolsu"], id)));
        Assert.DoesNotContain("취소할 개인쪽지", await mj.GetStringAsync("/messages"));
        Assert.Equal(0, await Svc(s => s.UnreadAsync(_u["minji"])));
        Assert.Equal(HttpStatusCode.NotFound, (await mj.GetAsync($"/messages/{id}")).StatusCode);
        var after = await cs.GetStringAsync($"/messages/{id}");
        Assert.Contains("보내기를 취소했어요 · 받는 사람 쪽지함에서 사라졌어요", after);
        Assert.DoesNotContain("ask=cancel", after);

        // 읽은 뒤: 버튼은 보이되 눌리지 않는다(disabled) + 서버도 거부
        await Dm(_u["cheolsu"], _u["minji"], "읽힌 개인쪽지");
        long id2; using (var raw = InMemoryDb.Raw(_db)) id2 = raw.Messages.Single(m => m.Body == "읽힌 개인쪽지").Id;
        await mj.GetStringAsync($"/messages/{id2}");   // 열면 읽음
        var read = await cs.GetStringAsync($"/messages/{id2}");
        Assert.Contains("class=\"mt-b mt-off\" disabled>보내기 취소</button>", read);
        Assert.Contains("상대가 이미 읽어서 보내기를 취소할 수 없어요.", read);
        Assert.DoesNotContain($"?ask=cancel", read);
        Assert.Equal(MsgError.AlreadyRead, await Svc(s => s.CancelAsync(_u["cheolsu"], id2)));
        Assert.Contains("class=\"mt-b mt-off\" disabled>보내기 취소</button>", await cs.GetStringAsync("/messages?box=sent"));
        Assert.Contains("취소함", await cs.GetStringAsync("/messages?box=sent"));   // 취소한 첫 쪽지는 「취소함」

        // 단체쪽지는 읽음과 상관없이 취소할 수 있다
        var t = await Login("eunhye@example.com");
        await Post(t, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = "읽혀도 취소되는 단체쪽지" });
        long gid; using (var raw = InMemoryDb.Raw(_db)) gid = raw.Messages.Single(m => m.Body == "읽혀도 취소되는 단체쪽지").Id;
        await cs.GetStringAsync($"/messages/{gid}");   // 학생이 읽음
        Assert.Contains($"?ask=cancel\">보내기 취소</a>", await t.GetStringAsync($"/messages/{gid}"));
        Assert.Equal(MsgError.None, await Svc(s => s.CancelAsync(_u["eunhye"], gid)));
    }

    [Fact]
    public async Task 쪽지_화면의_클래스_이름은_모두_mt_로_시작해_공용_CSS와_겹치지_않는다()
    {
        // 공용 site.css 에 .mt · .sec · .bar 같은 이름이 이미 있어, 겹치면 머리띠 위 흰 띠 · 버튼 어긋남이 생겼다(2026-12-01)
        Cards();
        var cs = await Login("cheolsu@example.com");
        await Dm(_u["cheolsu"], _u["minji"], "이름 겹침 점검");
        long id; using (var raw = InMemoryDb.Raw(_db)) id = raw.Messages.Single().Id;
        var pages = new[] { "/messages", "/messages?box=sent", "/messages/write", "/messages/write?Tab=list", $"/messages/{id}", $"/messages/{id}?ask=cancel", $"/messages/{id}?ask=delete", $"/messages?box=sent&ask=cancel&aid={id}", "/messages/write?handler=Find&q=" + Uri.EscapeDataString("박민"), "/messages/write?handler=Find&q=" + Uri.EscapeDataString("홍길") };
        foreach (var url in pages)
        {
            var html = await cs.GetStringAsync(url);
            var body = html.Contains("class=\"mtw\"") ? html[html.IndexOf("class=\"mtw\"", StringComparison.Ordinal)..] : html;
            var bad = System.Text.RegularExpressions.Regex.Matches(body, "class=\"([^\"]*)\"").SelectMany(m => m.Groups[1].Value.Split(' ', StringSplitOptions.RemoveEmptyEntries))
                .Where(c => c != "mtw" && !c.StartsWith("mt-")).Distinct().ToList();
            Assert.True(bad.Count == 0, $"{url}: 공용 이름과 겹칠 수 있는 클래스 {string.Join(", ", bad)}");
        }
    }

    [Fact]
    public async Task R379_3일_후는_누른_순간의_쪽지만_미루고_새_쪽지는_바로_알린다()
    {
        await Dm(_u["cheolsu"], _u["minji"], "미룬 쪽지");
        long first; using (var raw = InMemoryDb.Raw(_db)) first = raw.Messages.Single().Id;
        var mj = await Login("minji@example.com");
        HttpRequestMessage Req(string cookie) { var r = new HttpRequestMessage(HttpMethod.Get, "/elem"); r.Headers.Add("Cookie", $"{MsgPopup.SnoozeCookie}={cookie}"); return r; }
        var user = Uri.EscapeDataString(_u["minji"]);

        // 미룬 쪽지뿐이면 기한까지 조용하다(오늘 = 2027-01-05, 3일 후 = 01-08)
        Assert.DoesNotContain("data-mpop", await (await mj.SendAsync(Req($"{user}:2027-01-08:{first}"))).Content.ReadAsStringAsync());

        // 그 뒤에 온 새 쪽지는 기한 안이어도 팝업으로 알린다
        await Dm(_u["cheolsu"], _u["minji"], "미룬 뒤에 온 새 쪽지");
        var fresh = await (await mj.SendAsync(Req($"{user}:2027-01-08:{first}"))).Content.ReadAsStringAsync();
        Assert.Contains("data-mpop", fresh);
        Assert.Contains("미룬 뒤에 온 새 쪽지", fresh);
        Assert.Contains($"data-top=\"{first + 1}\"", fresh);   // 다시 미루면 이 번호까지 미룬다

        // 번호가 없는 옛 쿠키는 기한까지 모두 끈다(호환)
        await Dm(_u["cheolsu"], _u["minji"], "옛 쿠키 쪽지");
        Assert.DoesNotContain("data-mpop", await (await mj.SendAsync(Req($"{user}:2027-01-08"))).Content.ReadAsStringAsync());
        // 기한이 지났으면(2027-01-05 이전 날짜) 미루기는 끝난 것이다
        Assert.Contains("data-mpop", await (await mj.SendAsync(Req($"{user}:2027-01-05:{first}"))).Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task 쪽지함_머리띠는_왼쪽_쪽지함_글자_오른쪽_홈으로_쓰기_버튼은_탭_위에_있다()
    {
        var cs = await Login("cheolsu@example.com");
        var html = await cs.GetStringAsync("/messages");
        Assert.Contains("<span class=\"mt-bh-l\">", html);   // 왼쪽: 아이콘 + 「쪽지함」 — 링크가 아니다
        Assert.Contains("<h1>쪽지함</h1>", html);
        Assert.DoesNotContain("<a class=\"mt-bh-l\"", html);
        Assert.Contains("class=\"mt-bh-r\" href=\"/\"", html);   // 오른쪽: 홈으로
        Assert.Contains("홈으로</a>", html);
        var send = html.IndexOf("class=\"mt-send-btn\"", StringComparison.Ordinal);
        Assert.True(send > html.IndexOf("</header>", StringComparison.Ordinal) && send < html.IndexOf("class=\"mt-tabs\"", StringComparison.Ordinal));   // 머리띠 아래 · 탭 위
        Assert.DoesNotContain("class=\"mt-wb\"", html);   // 머리띠 안의 쓰기 버튼은 없다
        Assert.Contains("새 쪽지가 없어요", html);
        await Dm(_u["minji"], _u["cheolsu"], "안 읽은 쪽지");
        Assert.Contains("안 읽은 쪽지 1개", await cs.GetStringAsync("/messages"));
    }
}
