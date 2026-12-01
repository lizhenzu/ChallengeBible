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
}
