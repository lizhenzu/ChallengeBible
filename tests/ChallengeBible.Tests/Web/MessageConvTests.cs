using System.Net;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 대화형 쪽지함(ADR 0151, R-380): 상대별로 묶은 대화 · 대화 한 줄기(열면 읽음, 남의 대화는 못 염) · 알림 모아 보기 · 단체쪽지 탭 · 탭 배지.
/// </summary>
public partial class MessageTests
{
    private async Task<long> DmId(string from, string to, string body)
    {
        using var scope = _app.Services.CreateScope();
        var (e, id) = await scope.ServiceProvider.GetRequiredService<MessageService>().SendDirectAsync(from, to, body, null, CancellationToken.None);
        Assert.Equal(MsgError.None, e);
        return id;
    }

    [Fact]
    public async Task R380_대화는_상대별로_묶이고_최근_순_안_읽은_수는_받은_것만()
    {
        var a = await DmId(_u["cheolsu"], _u["minji"], "민지야 안녕");
        await DmId(_u["minji"], _u["cheolsu"], "철수 안녕");
        await DmId(_u["minji"], _u["cheolsu"], "주일에 봐");
        await DmId(_u["eunhye"], _u["cheolsu"], "선생님이야");

        var list = await Svc(s => s.ConversationsAsync(_u["cheolsu"]));
        Assert.Equal(["이은혜", "박민지"], list.Select(c => c.Name));   // 상대 두 명, 최근 대화가 위
        var mj = list.Single(c => c.Name == "박민지");
        Assert.Equal((2, "주일에 봐", false, "학생", "초등부"), (mj.Unread, mj.Last, mj.LastMine, mj.Role, mj.Dept));
        Assert.True(mj.Key > a);   // 주소 번호 = 그 대화의 가장 새 쪽지

        var mine = (await Svc(s => s.ConversationsAsync(_u["minji"]))).Single();
        Assert.Equal((1, "나: 주일에 봐", true), (mine.Unread, mine.Last, mine.LastMine));   // 내가 보낸 것은 안 읽은 수에 안 든다(받은 「민지야 안녕」 1개만)
        Assert.Equal((3, 0, 0), await Svc(s => s.BoxCountsAsync(_u["cheolsu"])));
    }

    [Fact]
    public async Task R380_대화를_열면_받은_쪽지는_읽음_남의_대화는_못_연다_취소_지움은_각자_보인다()
    {
        var a = await DmId(_u["cheolsu"], _u["minji"], "첫 쪽지");
        var b = await DmId(_u["minji"], _u["cheolsu"], "답장");
        var c = await DmId(_u["cheolsu"], _u["minji"], "취소할 쪽지");
        Assert.Equal(MsgError.None, await Svc(s => s.CancelAsync(_u["cheolsu"], c)));

        // 철수가 연다: 말풍선 3개(취소한 것은 「취소」로), 받은 「답장」은 읽음이 된다
        var t = (await Svc(s => s.ThreadAsync(_u["cheolsu"], a)))!;
        Assert.Equal(("박민지", "학생", (string?)null), (t.With.Name, t.With.Role, t.With.Phone));
        Assert.Equal(["첫 쪽지", "답장", "취소할 쪽지"], t.Items.Select(x => x.Body));
        Assert.Equal([true, false, true], t.Items.Select(x => x.Mine));
        Assert.True(t.Items[2].Canceled);
        Assert.True(t.Items[0].Cancelable);   // 민지가 아직 안 읽었다
        using (var raw = InMemoryDb.Raw(_db)) Assert.NotNull(raw.Messages.Single(m => m.Id == b).ReadUtc);

        // 민지 쪽: 취소한 쪽지는 없다. 연 뒤에는 철수 쪽 「첫 쪽지」가 읽음이라 취소할 수 없다
        var t2 = (await Svc(s => s.ThreadAsync(_u["minji"], b)))!;
        Assert.Equal(["첫 쪽지", "답장"], t2.Items.Select(x => x.Body));
        Assert.False((await Svc(s => s.ThreadAsync(_u["cheolsu"], a)))!.Items[0].Cancelable);

        // 남의 대화 번호로는 못 연다(은혜는 이 대화의 사람이 아니다), 취소한 쪽지 번호로 민지는 못 연다
        Assert.Null(await Svc(s => s.ThreadAsync(_u["eunhye"], a)));
        Assert.Null(await Svc(s => s.ThreadAsync(_u["minji"], c)));

        // 나만 삭제: 내 대화에서만 빠진다
        Assert.Equal(MsgError.None, await Svc(s => s.DeleteAsync(_u["cheolsu"], b)));
        Assert.Equal(["첫 쪽지", "취소할 쪽지"], (await Svc(s => s.ThreadAsync(_u["cheolsu"], a)))!.Items.Select(x => x.Body));
        Assert.Equal(["첫 쪽지", "답장"], (await Svc(s => s.ThreadAsync(_u["minji"], b)))!.Items.Select(x => x.Body));
    }

    [Fact]
    public async Task R380_알림과_개선_쪽지는_대화가_아니라_알림_단체쪽지는_단체쪽지_탭()
    {
        using (var scope = _app.Services.CreateScope())
        {
            var svc = scope.ServiceProvider.GetRequiredService<MessageService>();
            await svc.NotifyDeptAsync(_u["minji"], _kids.Id, "유년부 알림", "김하나 학부모가 유년부에 들어왔어요");
            Assert.Equal(MsgError.None, await svc.FeedbackAsync(_u["cheolsu"], _kids.Id, "화면이 좋아요", anonymous: false));
            Assert.Equal(MsgError.None, await svc.GroupAsync(_u["eunhye"], _kids.Id, "이번 주 예배 9시"));
        }
        // superadmin: 자동 알림 + 개선 쪽지는 알림으로, 대화에는 없다
        var alerts = await Svc(s => s.AlertsAsync("superadmin"));
        Assert.Contains(alerts, r => r.Body == "화면이 좋아요");
        Assert.Contains(alerts, r => r.Body == "김하나 학부모가 유년부에 들어왔어요");
        Assert.Empty(await Svc(s => s.ConversationsAsync("superadmin")));
        Assert.Equal(2, (await Svc(s => s.BoxCountsAsync("superadmin"))).Alert);
        await Svc(s => s.AlertsAsync("superadmin", markRead: true));
        Assert.Equal(0, (await Svc(s => s.BoxCountsAsync("superadmin"))).Alert);

        // 철수: 보낸 실명 개선 쪽지는 superadmin 과의 대화에 남는다, 받은 단체쪽지는 단체쪽지 탭
        Assert.Equal(["화면이 좋아요"], (await Svc(s => s.ConversationsAsync(_u["cheolsu"]))).Select(c => c.Last.Replace("나: ", "")));
        var g = await Svc(s => s.GroupBoxAsync(_u["cheolsu"]));
        Assert.Equal(("이번 주 예배 9시", false), (g.Single().Body, g.Single().Mine));
        Assert.Equal(1, (await Svc(s => s.BoxCountsAsync(_u["cheolsu"]))).Group);
        var sent = await Svc(s => s.GroupBoxAsync(_u["eunhye"]));
        Assert.True(sent.Single().Mine);   // 보낸 단체쪽지도 같은 탭
    }

    [Fact]
    public async Task R380_대화에서_가장_새_쪽지를_지워도_대화로_돌아간다_404가_나지_않는다()
    {
        var cs = await Login("cheolsu@example.com");
        var first = await DmId(_u["cheolsu"], _u["minji"], "첫 쪽지");
        var last = await DmId(_u["cheolsu"], _u["minji"], "마지막 쪽지");

        // 「취소하고 나도 삭제」: 대화 번호(= 마지막 쪽지)가 지워져도 남은 첫 쪽지의 대화로 돌아간다
        var r1 = await Post(cs, $"/messages/c/{last}?ask=cancel&mid={last}", "/messages?handler=Cancel", new() { ["id"] = last.ToString(), ["del"] = "true", ["back"] = $"/messages/c/{last}" });
        Assert.Equal($"/messages/c/{first}", r1.Headers.Location!.OriginalString);
        Assert.Equal(HttpStatusCode.OK, (await cs.GetAsync($"/messages/c/{first}")).StatusCode);

        // 마지막 하나까지 지우면 쪽지함으로
        var r2 = await Post(cs, $"/messages/c/{first}?ask=delete&mid={first}", "/messages?handler=Delete", new() { ["id"] = first.ToString(), ["box"] = "in", ["back"] = $"/messages/c/{first}" });
        Assert.Equal("/messages", r2.Headers.Location!.OriginalString);

        // 「나만 삭제」로 가장 새 쪽지만 지워도 마찬가지
        var a = await DmId(_u["cheolsu"], _u["eunhye"], "선생님 하나");
        var b = await DmId(_u["cheolsu"], _u["eunhye"], "선생님 둘");
        var r3 = await Post(cs, $"/messages/c/{b}?ask=delete&mid={b}", "/messages?handler=Delete", new() { ["id"] = b.ToString(), ["box"] = "in", ["back"] = $"/messages/c/{b}" });
        Assert.Equal($"/messages/c/{a}", r3.Headers.Location!.OriginalString);
        Assert.Equal(HttpStatusCode.OK, (await cs.GetAsync($"/messages/c/{a}")).StatusCode);

        // 대화 밖(알림 · 쪽지함)에서 누른 것은 원래 돌아갈 곳 그대로
        var c = await DmId(_u["cheolsu"], _u["eunhye"], "셋");
        var r4 = await Post(cs, $"/messages/c/{c}?ask=delete&mid={c}", "/messages?handler=Delete", new() { ["id"] = c.ToString(), ["box"] = "in", ["back"] = "/messages?f=unread" });
        Assert.Equal("/messages?f=unread", r4.Headers.Location!.OriginalString);
    }

    /// <summary>
    /// 화면 확인용(CB_SCREENS_DIR 이 있을 때만): 쪽지 관련 모든 화면을 역할별로 HTML 로 저장한다(CSS 를 안에 넣은 정적 파일, 시험용 예시 데이터라 실제 개인정보 없음).
    /// 디자인 시안방에 전달할 때 쓴다.
    /// </summary>
    [Fact]
    public async Task 화면_저장_쪽지_전체()
    {
        var dir = Environment.GetEnvironmentVariable("CB_SCREENS_DIR");
        if (dir is null) return;
        Cards();
        using (var raw = InMemoryDb.Raw(_db))
        {
            var ea = raw.Users.Single(u => u.UserName == _u["eunhye"]);
            raw.SaveChanges();
        }
        InMemoryDb.AddRole(_db, InMemoryDb.Raw(_db).Users.Single(u => u.UserName == _u["eunhye"]).Id, IdentityRoles.Admin);   // 이은혜 = 교사 + 부서 관리자
        string Out(string name) => name;
        async Task Save(string name, string html) => await ScreenDump.Write(html, name);

        // 데이터: 학생 철수 ↔ 교사 은혜 · 학생 민지(긴 글 포함), 단체쪽지, 알림
        var m1 = await DmId(_u["minji"], _u["cheolsu"], "철수야 이번 주일에 같이 퀴즈 풀자");
        await DmId(_u["cheolsu"], _u["minji"], "좋아! 몇 시에 올 거야?");
        var m2 = await DmId(_u["minji"], _u["cheolsu"], "선생님 이번 주일에 늦을 것 같아요 죄송해요 그리고 어머니께서 전화 드린다고 하셨어요 아주 긴 글이라도 화면 폭을 넘지 않고 두 줄까지만 보여야 해요");
        var e1 = await DmId(_u["eunhye"], _u["cheolsu"], "이번 주 암송 잘했어! 다음 주 말씀도 같이 외워 보자. 화이팅!");
        var e2 = await DmId(_u["cheolsu"], _u["eunhye"], "감사합니다 선생님!");
        using (var scope = _app.Services.CreateScope())
        {
            var svc = scope.ServiceProvider.GetRequiredService<MessageService>();
            Assert.Equal(MsgError.None, await svc.GroupAsync(_u["eunhye"], _kids.Id, "이번 주일 성탄 발표회 연습이 있어요. 9시까지 와 주세요!"));
            await svc.NotifyDeptAsync(_u["minji"], _kids.Id, "유년부 알림", "김하나 학부모가 유년부에 들어왔어요 · 가입하면서 바로 들어왔어요. 이름과 연락처를 확인해 주세요. 매우 긴 알림 글도 화면 폭을 넘지 않아야 해요");
            await svc.NotifyDeptAsync(_u["minji"], _kids.Id, "유년부 알림", "이도윤 학생이 유년부에 들어왔어요 · 새친구로 등록됐어요.");
        }
        long gid; using (var raw = InMemoryDb.Raw(_db)) gid = raw.Messages.First(m => m.Kind == MessageKinds.Broadcast).Id;

        var st = await Login("cheolsu@example.com");     // 학생
        var te = await Login("eunhye@example.com");      // 교사 · 부서 관리자
        var sa = await Login("superadmin@example.com");  // 플랫폼 관리자

        // 학생
        await Save("학생-01-쪽지함-대화", await st.GetStringAsync("/messages"));
        await Save("학생-02-쪽지함-안읽음-필터", await st.GetStringAsync("/messages?f=unread"));
        await Save("학생-03-쪽지함-단체쪽지-탭", await st.GetStringAsync("/messages?tab=group"));
        await Save("학생-04-대화", await st.GetStringAsync($"/messages/c/{e1}"));
        await Save("학생-05-대화-삭제-팝업", await st.GetStringAsync($"/messages/c/{e1}?ask=delete&mid={e2}"));
        await Save("학생-06-대화-보내기취소-팝업", await st.GetStringAsync($"/messages/c/{e1}?ask=cancel&mid={e2}"));
        await Save("학생-07-쓰기-받는사람-이름찾기", await st.GetStringAsync("/messages/write"));
        await Save("학생-08-쓰기-받는사람-부서명단", await st.GetStringAsync("/messages/write?Tab=list"));
        var pick = await Post(st, "/messages/write", "/messages/write?handler=Pick", new() { ["pick"] = _u["minji"] });
        await Save("학생-09-쓰기-고른뒤", await pick.Content.ReadAsStringAsync());
        var empty = await Post(st, "/messages/write", "/messages/write", new() { ["To"] = _u["minji"], ["Body"] = " " });
        await Save("학생-10-쓰기-내용-비어있음", await empty.Content.ReadAsStringAsync());
        await Save("학생-11-읽기-단체쪽지", await st.GetStringAsync($"/messages/{gid}"));

        // 교사 · 부서 관리자
        await Save("교사관리자-01-쪽지함-대화", await te.GetStringAsync("/messages"));
        await Save("교사관리자-02-쪽지함-단체쪽지-탭", await te.GetStringAsync("/messages?tab=group"));
        await Save("교사관리자-03-단체쪽지-보내기취소-팝업", await te.GetStringAsync($"/messages?tab=group&ask=cancel&aid={gid}"));
        await Save("교사관리자-04-알림-모아-보기", await te.GetStringAsync("/messages/alerts"));
        await Save("교사관리자-05-대화", await te.GetStringAsync($"/messages/c/{e1}"));
        await Save("교사관리자-06-쓰기-개인쪽지", await te.GetStringAsync("/messages/write"));
        await Save("교사관리자-07-쓰기-단체쪽지", await te.GetStringAsync("/messages/write?Mode=group"));
        var gdone = await Post(te, "/messages/write?Mode=group", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = "다음 주일은 야외 예배예요" });
        await Save("교사관리자-08-쓰기-보냈어요-단체쪽지", await te.GetStringAsync("/messages/write?done=true"));
        await Save("교사관리자-09-읽기-보낸-단체쪽지", await te.GetStringAsync($"/messages/{gid}"));

        // 플랫폼 관리자
        await Save("플랫폼관리자-01-쪽지함", await sa.GetStringAsync("/messages"));
        await Save("플랫폼관리자-02-알림-모아-보기", await sa.GetStringAsync("/messages/alerts"));
        await Save("플랫폼관리자-03-쓰기-단체쪽지-부서-체크", await sa.GetStringAsync("/messages/write?Mode=group"));
        var none = await Post(sa, "/messages/write?Mode=group", "/messages/write", new() { ["Mode"] = "group", ["Body"] = "부서를 안 골랐어요" });
        await Save("플랫폼관리자-04-쓰기-부서-안-고름-오류", await none.Content.ReadAsStringAsync());
        using (var scope = _app.Services.CreateScope())
            Assert.Equal(MsgError.None, await scope.ServiceProvider.GetRequiredService<MessageService>().FeedbackAsync(_u["cheolsu"], _kids.Id, "화면이 좋아요", anonymous: false));
        long fbId; using (var raw = InMemoryDb.Raw(_db)) fbId = raw.Messages.First(m => m.Kind == MessageKinds.Feedback).Id;
        await Save("답-03-받은-개선-쪽지-읽기", await sa.GetStringAsync($"/messages/{fbId}"));
        await Save("답-02-대화-플랫폼관리자-상대", await st.GetStringAsync($"/messages/c/{fbId}"));
    }

    [Fact]
    public async Task 대화_헤더는_쪽지함_경로_1대1_대화_위_상대_띠_아래_이름과_역할_칩_선생님_없음()
    {
        var cs = await Login("cheolsu@example.com");
        var te = await Login("eunhye@example.com");
        var eu = await DmId(_u["eunhye"], _u["cheolsu"], "선생님이 보낸 쪽지");
        var me = await DmId(_u["cheolsu"], _u["eunhye"], "내가 보낸 쪽지");

        // 학생이 교사와의 대화를 본다
        var h = await cs.GetStringAsync($"/messages/c/{eu}");
        Assert.Contains("class=\"mt-c1\" href=\"/messages\"", h);   // 「쪽지함」
        Assert.Contains("<span class=\"mt-cur\" aria-current=\"page\">1:1 대화</span>", h);   // 경로 끝은 글자만, h1 은 상대 이름
        Assert.Contains("class=\"mt-bh-r\" href=\"/\"", h);
        Assert.Contains("class=\"mt-sticky\"", h);   // 머리띠 + 상대 띠가 한 덩어리로 고정
        Assert.Contains("<span class=\"mt-pav\" aria-hidden=\"true\">이</span>", h);   // 첫 글자 동그라미(장식)
        Assert.Matches(@"<h1>이은혜</h1>\s*<span class=""mt-chip"">교사</span>", h);   // 이름 + 역할 칩, 「선생님」은 붙이지 않는다
        Assert.DoesNotContain("선생님</span>", h);
        Assert.Contains("<p>1:1 대화</p>", h);
        Assert.Equal(1, System.Text.RegularExpressions.Regex.Matches(h, "<h1[ >]").Count);   // h1 은 상대 이름 하나
        Assert.True(h.IndexOf("class=\"mt-peer\"", StringComparison.Ordinal) > h.IndexOf("</header>", StringComparison.Ordinal));   // 머리띠 아래 상대 띠
        Assert.DoesNotContain(">‹<", h);

        // 말풍선 아래 버튼 순서: 「나만 삭제 → 보내기 취소」
        var mine = await cs.GetStringAsync($"/messages/c/{me}");
        Assert.True(mine.IndexOf("?ask=delete&mid=" + me, StringComparison.Ordinal) < mine.IndexOf("?ask=cancel&mid=" + me, StringComparison.Ordinal));

        // 교사가 학생과의 대화를 본다
        var h2 = await te.GetStringAsync($"/messages/c/{eu}");
        Assert.Matches(@"<h1>김철수</h1>\s*<span class=""mt-chip"">학생</span>", h2);

        // 플랫폼 관리자와의 대화(실명 개선 쪽지): 같은 헤더, 역할 칩은 「플랫폼 관리자」
        using (var scope = _app.Services.CreateScope())
            Assert.Equal(MsgError.None, await scope.ServiceProvider.GetRequiredService<MessageService>().FeedbackAsync(_u["cheolsu"], _kids.Id, "화면이 좋아요", anonymous: false));
        long fb; using (var raw = InMemoryDb.Raw(_db)) fb = raw.Messages.Single(m => m.Kind == MessageKinds.Feedback).Id;
        var h3 = await cs.GetStringAsync($"/messages/c/{fb}");
        Assert.Matches(@"<h1>운영자</h1>\s*<span class=""mt-chip"">플랫폼 관리자</span>", h3);

        // 받은 개선 쪽지 읽기는 「쪽지함 › 알림」
        var sa = await Login("superadmin@example.com");
        Assert.Contains("aria-current=\"page\">알림</h1>", await sa.GetStringAsync($"/messages/{fb}"));

        // CSS 값(통일 시안): 머리띠 좌우 8px · 고정, 상대 띠 12px 20px, 동그라미 40px, 칩은 줄지 않음
        var css = await _app.CreateClient().GetStringAsync("/css/msg-new.css");
        Assert.Contains(".mt-bar-in { max-width: 760px; margin: 0 auto; height: 56px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 8px; }", css);
        Assert.Contains(".mt-sticky { position: sticky; top: 0; z-index: 20; }", css);
        Assert.Contains(".mt-peer-in { max-width: 760px; margin: 0 auto; padding: 12px 20px;", css);
        Assert.Contains(".mt-pav { flex: none; width: 40px; height: 40px;", css);
        Assert.Contains(".mt-pnrow .mt-chip { flex: none; margin: 0; }", css);
    }
}
