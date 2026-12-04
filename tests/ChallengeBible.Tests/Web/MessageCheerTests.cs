using System.Net;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 응원(ADR 0154, R-383 ~ R-386): 응원은 쪽지의 한 종류 — 하루 1번(4가지 도전 합쳐서, 부서 시간대 날짜), 대화에 말풍선(도전 이모지) · [답장 응원] ·
/// 30일 안내, 참여자 목록은 부서 안만, 임시 부서에는 없음, 365축복기도 참여자(한 번이라도 기도한 어른만).
/// </summary>
public partial class MessageTests
{
    private async Task<(MsgError Error, long Id)> Cheer(string from, string to, string topic, string body = "힘내요")
    {
        using var scope = _app.Services.CreateScope();
        return await Svc(scope).SendCheerAsync(from, to, topic, body, null, CancellationToken.None);
    }

    /// <summary>나중에 만든 계정에 로그인할 수 있게 비밀번호를 준다.</summary>
    private void SetPasswords()
    {
        using var raw = InMemoryDb.Raw(_db);
        foreach (var u in raw.Users.Where(u => u.PasswordHash == "-")) u.PasswordHash = new Microsoft.AspNetCore.Identity.PasswordHasher<AppUser>().HashPassword(u, "1234");
        raw.SaveChanges();
    }

    private FixedTime Clock => (FixedTime)_app.Services.GetRequiredService<TimeProvider>();

    [Fact]
    public async Task R385_같은_사람에게_응원은_하루_한_번_4가지_도전_합쳐서_부서_시간대_날짜로()
    {
        Assert.Equal(MsgError.None, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Mission)).Error);
        Assert.Equal(MsgError.AlreadyCheered, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Reading)).Error);   // 다른 도전이어도 같은 사람은 하루 1번
        Assert.Equal(MsgError.AlreadyCheered, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Prayer365)).Error);
        Assert.Equal(MsgError.None, (await Cheer(_u["cheolsu"], _u["minji"], CheerTopics.Reading)).Error);              // 다른 사람에게는 보낼 수 있다
        Assert.Equal(MsgError.None, (await Cheer(_u["eunhye"], _u["cheolsu"], CheerTopics.Copy)).Error);                // 반대 방향은 따로 센다
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(1, raw.Messages.Count(m => m.Kind == MessageKinds.Cheer && m.SenderUserName == _u["cheolsu"] && m.RecipientUserName == _u["eunhye"]));

        // 날짜는 보내는 사람 부서 시간대(서울) — 23:59(서울)은 같은 날, 00:01(서울)은 다음 날
        var start = Clock.Now;
        Clock.Now = new DateTimeOffset(2027, 1, 5, 14, 59, 0, TimeSpan.Zero);
        Assert.Equal(MsgError.AlreadyCheered, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Mission)).Error);
        Clock.Now = new DateTimeOffset(2027, 1, 5, 15, 1, 0, TimeSpan.Zero);
        Assert.Equal(MsgError.None, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Mission)).Error);
        Clock.Now = start;
    }

    [Fact]
    public async Task R385_응원_글_검사와_나에게_보내기_모르는_도전은_성경미션으로()
    {
        Assert.Equal(MsgError.NoRecipient, (await Cheer(_u["cheolsu"], _u["cheolsu"], CheerTopics.Mission)).Error);   // 나에게는 보내지 않는다
        Assert.Equal(MsgError.NoRecipient, (await Cheer(_u["cheolsu"], "nobody", CheerTopics.Mission)).Error);
        Assert.Equal(MsgError.Empty, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Mission, "  ")).Error);
        Assert.Equal(MsgError.TooLong, (await Cheer(_u["cheolsu"], _u["eunhye"], CheerTopics.Mission, new string('가', 1001))).Error);
        Assert.Equal(MsgError.None, (await Cheer(_u["cheolsu"], _u["eunhye"], "엉뚱한도전")).Error);
        using var raw = InMemoryDb.Raw(_db);
        var m = raw.Messages.Single(x => x.Kind == MessageKinds.Cheer);
        Assert.Equal((CheerTopics.Mission, new DateOnly(2027, 1, 5)), (m.Topic, m.CheerDay));
    }

    [Fact]
    public async Task R384_응원은_대화에_도전_이모지_말풍선으로_보이고_안_읽은_수에_든다()
    {
        var id = (await Cheer(_u["minji"], _u["cheolsu"], CheerTopics.Reading, "통독 힘내요")).Id;
        await DmId(_u["cheolsu"], _u["minji"], "고마워");

        var list = await Svc(s => s.ConversationsAsync(_u["cheolsu"]));
        var conv = Assert.Single(list);
        Assert.Equal((1, "박민지"), (conv.Unread, conv.Name));
        Assert.Equal(1, await Svc(s => s.UnreadAsync(_u["cheolsu"])));
        Assert.Equal((1, 0, 0), await Svc(s => s.BoxCountsAsync(_u["cheolsu"])));

        var t = (await Svc(s => s.ThreadAsync(_u["cheolsu"], id)))!;
        var cheer = t.Items.Single(b => b.Cheer);
        Assert.Equal(("통독 힘내요", CheerTopics.Reading, "📚", false), (cheer.Body, cheer.Topic, cheer.Emoji, cheer.Mine));
        Assert.False(t.Items.Single(b => !b.Cheer).Cheer);   // 일반 쪽지는 그대로
        Assert.Equal(0, await Svc(s => s.UnreadAsync(_u["cheolsu"])));   // 열면 읽음
    }

    [Fact]
    public async Task R384_대화_화면은_30일_안내와_응원_이모지_답장_응원_버튼을_보이고_하루_한_번을_지킨다()
    {
        var id = (await Cheer(_u["cheolsu"], _u["minji"], CheerTopics.Reading, "통독 힘내요")).Id;
        var mj = await Login("minji@example.com");
        var page = await mj.GetStringAsync($"/messages/c/{id}");
        Assert.Contains("메시지는 30일 후 자동으로 지워져요", page);
        Assert.Contains("&#x1F4DA;", page);   // 📚 (Razor 가 이모지를 문자 참조로 내보낸다)
        Assert.Contains("통독 힘내요", page);
        Assert.Contains(">답장 응원<", page);

        // 답장 응원: 쓰기 창(기본 문구) → 보내기 → 응원함 ✓
        var write = await mj.GetStringAsync($"/messages/c/{id}?re={id}");
        Assert.Contains(CheerTopics.DefaultText(CheerTopics.Reading), write);
        Assert.Contains("답장 응원 중 ↓", write);                          // 시안 답장응원 ①: 쓰는 동안 칩은 회색
        Assert.DoesNotContain(">답장 응원<", write);
        Assert.Contains("class=\"mt-cheerx\"", write);                    // ② 닫기
        Assert.DoesNotContain("data-ms-body", write);                      // ③ 응원을 쓰는 동안 일반 답장 칸은 숨김
        Assert.Contains("data-ms-body", await mj.GetStringAsync($"/messages/c/{id}"));   // 평소에는 있다
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is { Length: > 0 }) await ScreenDump.Write(write, "msg-답장응원");   // 화면 확인용
        var r = await Post(mj, $"/messages/c/{id}?re={id}", $"/messages/c/{id}?handler=Cheer", new() { ["re"] = id.ToString(), ["Body"] = "고마워요, 철수도 힘내!" });
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        using (var raw = InMemoryDb.Raw(_db))
        {
            var reply = raw.Messages.Single(m => m.Kind == MessageKinds.Cheer && m.SenderUserName == _u["minji"]);
            Assert.Equal((_u["cheolsu"], CheerTopics.Reading, id, "고마워요, 철수도 힘내!"), (reply.RecipientUserName, reply.Topic, reply.ReplyToId, reply.Body));
        }
        var after = await mj.GetStringAsync($"/messages/c/{id}");
        Assert.Contains("응원함 ✓", after);
        Assert.DoesNotContain(">답장 응원<", after);
        var again = await Post(mj, $"/messages/c/{id}?re={id}", $"/messages/c/{id}?handler=Cheer", new() { ["re"] = id.ToString(), ["Body"] = "또" });
        Assert.Contains("오늘은 이미 응원했어요", await again.Content.ReadAsStringAsync());
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(1, raw.Messages.Count(m => m.Kind == MessageKinds.Cheer && m.SenderUserName == _u["minji"]));

        // 내가 보낸 응원 말풍선에는 [답장 응원]이 없다
        Assert.DoesNotContain(">답장 응원<", await (await Login("cheolsu@example.com")).GetStringAsync($"/messages/c/{id}"));
    }

    [Fact]
    public async Task R383_참여자_목록의_응원은_같은_부서_사람에게만_나에게도_다른_부서에도_임시_부서에도_못_보낸다()
    {
        var cs = await Login("cheolsu@example.com");
        await cs.GetAsync("/kids");
        async Task<HttpResponseMessage> Send(string slug, string target, string? body = null, bool send = true)
        {
            var form = new Dictionary<string, string> { ["target"] = target, ["topic"] = CheerTopics.Copy, ["scope"] = "dept", ["back"] = $"/{slug}/copy/participants" };
            if (body is not null) form["body"] = body;
            if (send) form["send"] = "1";
            return await Post(cs, "/messages/write", $"/{slug}/cheer", form);
        }

        var open = await (await Send("kids", _u["eunhye"], send: false)).Content.ReadAsStringAsync();   // 쓰기 창: 도전별 기본 문구
        Assert.Contains(CheerTopics.DefaultText(CheerTopics.Copy), open);
        var ok = await (await Send("kids", _u["eunhye"], "필사 힘내요")).Content.ReadAsStringAsync();
        Assert.Contains("응원을 보냈어요", ok);
        using (var raw = InMemoryDb.Raw(_db))
        {
            var m = raw.Messages.Single(x => x.Kind == MessageKinds.Cheer);
            Assert.Equal((_u["cheolsu"], _u["eunhye"], CheerTopics.Copy, "필사 힘내요"), (m.SenderUserName, m.RecipientUserName, m.Topic, m.Body));
        }
        Assert.Contains("오늘은 이미", await (await Send("kids", _u["eunhye"], "또")).Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.NotFound, (await Send("kids", _u["minji"], "다른 부서")).StatusCode);       // 다른 부서 사람은 1인 목록에 없다
        Assert.Equal(HttpStatusCode.NotFound, (await Send("kids", _u["cheolsu"], "나에게")).StatusCode);       // 나에게는 못 보낸다
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(1, raw.Messages.Count(x => x.Kind == MessageKinds.Cheer));

        // 임시 부서(처음 오신 분)에는 응원이 없다(R-383, R-172)
        var lobby = InMemoryDb.SeedTenant(_db, "welcome", "LOBBY1");
        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(t => t.Id == lobby.Id).IsLobby = true; raw.SaveChanges(); }
        Add("newbie", "새손님", lobby, Roles.Participant);
        Add("newbie2", "새손님둘", lobby, Roles.Participant);
        SetPasswords();
        var nb = await Login("newbie@example.com");
        var lr = await Post(nb, "/messages/write", "/welcome/cheer", new() { ["target"] = _u["newbie2"], ["topic"] = CheerTopics.Mission, ["scope"] = "dept", ["back"] = "/welcome", ["send"] = "1" });
        Assert.Equal(HttpStatusCode.NotFound, lr.StatusCode);
    }

    [Fact]
    public async Task R383_365축복기도_참여자는_한_번이라도_기도한_어른만_응원_버튼은_나를_뺀다_학생에게는_화면이_없다()
    {
        Add("mom", "엄마", _kids, Roles.Guardian);
        using (var raw = InMemoryDb.Raw(_db))
        {
            var today = new DateOnly(2027, 1, 5);
            foreach (var key in new[] { "mom", "eunhye" })
                raw.Prayer365Logs.Add(new Prayer365Log { TenantId = _kids.Id, UserName = _u[key], PrayDate = today, MonthDay = "01-05", PrayedUtc = Clock.Now.UtcDateTime });
            raw.SaveChanges();
        }
        SetPasswords();

        var teacher = await Login("eunhye@example.com");
        var page = await teacher.GetStringAsync("/kids/prayer365/participants");
        Assert.Contains("엄마", page);
        Assert.Contains(">응원하기<", page);                 // 엄마에게는 응원 버튼
        Assert.Equal(1, System.Text.RegularExpressions.Regex.Matches(page, "name=\"target\"").Count);   // 나(이은혜)는 버튼이 없다
        Assert.DoesNotContain("김철수", page);               // 기도하지 않은 사람 · 학생은 나오지 않는다
        Assert.Contains("class=\"mt-bar\"", page);           // 쪽지함과 같은 머리띠(십자가 › 참여자 · 홈으로)
        Assert.Contains("참여자</h1>", page);
        Assert.DoesNotContain("aria-label=\"돌아가기\"", page);   // 글자 없는 「‹」는 없다
        Assert.Contains("함께 기도한 사람 2명", page);         // 요약(나 포함)
        Assert.Contains("오늘 2명 · 응원 안 한 사람 1명", page);
        Assert.Contains("오늘 기도 2", page);
        var nc = await teacher.GetStringAsync("/kids/prayer365/participants?f=nocheer");   // 응원 안 함 칩: 나는 빠진다
        Assert.Contains("엄마", nc);
        Assert.DoesNotContain("이은혜", nc.Substring(nc.IndexOf("chp-list", StringComparison.Ordinal)));
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is { Length: > 0 }) await ScreenDump.Write(page, "p365-참여자");   // 화면 확인용

        Assert.Equal(HttpStatusCode.NotFound, (await (await Login("cheolsu@example.com")).GetAsync("/kids/prayer365/participants")).StatusCode);   // 학생에게는 없는 화면(R-316)
    }
}

public partial class MessageTests
{
    [Fact]
    public async Task R387_30일_지난_쪽지는_모든_종류가_사라지고_30일_안_것은_남는다()
    {
        var now = Clock.Now.UtcDateTime;
        long oldDirect, oldBroadcast, newDirect;
        using (var raw = InMemoryDb.Raw(_db))
        {
            Message M(string kind, DateTime at, string? to) => new() { Kind = kind, SenderUserName = _u["cheolsu"], RecipientUserName = to, Body = "x", SentUtc = at };
            var a = M(MessageKinds.Direct, now.AddDays(-31), _u["eunhye"]);
            var b = M(MessageKinds.Broadcast, now.AddDays(-45), null);
            var c = M(MessageKinds.Direct, now.AddDays(-29), _u["eunhye"]);
            var d = M(MessageKinds.Cheer, now.AddDays(-40), _u["minji"]);
            var e = M(MessageKinds.System, now.AddDays(-100), _u["minji"]);
            raw.Messages.AddRange(a, b, c, d, e);
            raw.SaveChanges();
            raw.MessageTargets.Add(new MessageTarget { MessageId = b.Id, TenantId = raw.Tenants.First().Id });
            raw.MessageReceipts.Add(new MessageReceipt { MessageId = b.Id, UserName = _u["eunhye"], ReadUtc = now });
            raw.SaveChanges();
            (oldDirect, oldBroadcast, newDirect) = (a.Id, b.Id, c.Id);
        }
        using (var scope = _app.Services.CreateScope()) Assert.Equal(4, await Svc(scope).PurgeExpiredAsync());
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal(new[] { newDirect }, raw.Messages.Select(m => m.Id).ToArray());
            Assert.Empty(raw.MessageTargets);                       // 받는 부서 · 읽음 기록도 함께 지운다
            Assert.Empty(raw.MessageReceipts);
        }
        using (var scope = _app.Services.CreateScope()) Assert.Equal(0, await Svc(scope).PurgeExpiredAsync());   // 다시 해도 그대로
    }

    [Fact]
    public async Task R387_쪽지함을_열면_30일_지난_쪽지를_지우고_1000통씩_나눠_모두_지운다()
    {
        var now = Clock.Now.UtcDateTime;
        using (var raw = InMemoryDb.Raw(_db))
        {
            for (var i = 0; i < 2300; i++) raw.Messages.Add(new Message { Kind = MessageKinds.Direct, SenderUserName = _u["cheolsu"], RecipientUserName = _u["eunhye"], Body = "x", SentUtc = now.AddDays(-31).AddMinutes(-i) });
            raw.Messages.Add(new Message { Kind = MessageKinds.Direct, SenderUserName = _u["cheolsu"], RecipientUserName = _u["eunhye"], Body = "최근", SentUtc = now.AddDays(-1) });
            raw.SaveChanges();
        }
        var c = await Login("eunhye@example.com");
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/messages")).StatusCode);
        using var after = InMemoryDb.Raw(_db);
        Assert.Equal("최근", after.Messages.Single().Body);
    }
}
