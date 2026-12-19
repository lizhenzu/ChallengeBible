using ChallengeBible.Domain.Rules;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Antiforgery;

namespace ChallengeBible.Web.Api;

public sealed record PressRequest(DateOnly Date, string[]? Items);
public sealed record QuizRequest(DateOnly Date, int? ChoiceId, string? AnswerText);
public sealed record DateRequest(DateOnly Date);
public sealed record UndoRequest(DateOnly Date, string? Item);
/// <summary>읽음 표시 카드의 「이 페이지 읽음으로 표시 / 취소」. 범위는 지금 화면의 페이지(없으면 오늘 말씀 범위 전체). On = 읽음 표시, false = 취소.</summary>
public sealed record WordReadRequest(DateOnly Date, bool On, byte? Book, short? StartChapter, short? StartVerse, short? EndChapter, short? EndVerse);

/// <summary>FamilyMilestone: 이 점수로 가족팀 합계가 처음 넘은 단계(R-96, 시안 가족축하 ①). 없으면 null.</summary>
public sealed record MissionResponse(bool Ok, int PointsEarned, int SeasonTotal, IReadOnlyList<string> CompletedItems,
    IReadOnlyList<int> MilestonesReached, string Message, bool? IsCorrect = null, int? AttemptsLeft = null,
    int? CorrectChoiceId = null, string? Explanation = null, FamilyCelebration? FamilyMilestone = null,
    int? ReadTotal = null, int? ReadCount = null, string? CorrectText = null);

/// <summary>
/// 미션 버튼 동작 JSON API(API 계약 5-1, ADR 0034). 화면은 Razor Pages, 버튼은 이 API 를 부르고 화면 일부만 바꾼다.
/// 모든 요청: 로그인 → 주소의 부서 → 승인된 소속 + 참여자 역할 → 위조 방지 토큰.
/// </summary>
public static class MissionApi
{
    public static void MapMissionApi(this WebApplication app)
    {
        var g = app.MapGroup("/api/{slug}/missions").RequireAuthorization().AddEndpointFilter<ParticipantEndpointFilter>();

        g.MapPost("/word", (PressRequest r, MissionService s, FamilyTeamService f, BibleMarkService m, ReadCardService rc, HttpContext h) => Press(r, Mission.Word, s, f, h, m, rc));
        g.MapPost("/word/read", WordRead);
        g.MapPost("/prayer", (PressRequest r, MissionService s, FamilyTeamService f, HttpContext h) => Press(r, Mission.Prayer, s, f, h, null, null));

        g.MapPost("/recite", async (DateRequest r, MissionService s, FamilyTeamService f, HttpContext h) =>
        {
            var pid = (string)h.Items[ParticipantEndpointFilter.ParticipantKey]!;
            var res = await s.PressAsync(pid, MissionItem.Recite, r.Date, h.RequestAborted);
            return Results.Ok(new MissionResponse(res.Ok, res.Added, res.SeasonPoints, res.Ok ? ["Recite"] : [], res.NewMilestones, Msg(res),
                FamilyMilestone: await Family(f, pid, res.Added, h)));
        });

        // 완료 취소(R-24, ADR 0070): 말씀 · 기도는 오늘, 암송은 이번 주. 퀴즈는 없음. 멱등(이미 취소됐으면 0점 성공)
        g.MapPost("/undo", async (UndoRequest r, MissionService s, FamilyTeamService f, BibleMarkService marks, ReadCardService rc, HttpContext h) =>
        {
            var pid = (string)h.Items[ParticipantEndpointFilter.ParticipantKey]!;
            if (r.Item is null || TryParse(r.Item) is not { } item || item == MissionItem.QuizCorrect)
                return Results.BadRequest(new { code = "BadItem", message = "취소할 수 없는 항목이에요." });
            var res = await s.UndoAsync(pid, item, r.Date, h.RequestAborted);
            if (!res.Ok) return Results.Ok(new MissionResponse(false, 0, res.SeasonPoints, [], [], res.Message));
            var day = await s.GetDayAsync(pid, r.Date, h.RequestAborted);
            int? readTotal = null, readCount = null;
            if (item is MissionItem.WordMe or MissionItem.WordParent && day.Word is { } uw)
            {
                if (!day.Done.Any(d => d.Mission() == Mission.Word))
                    await marks.UnreadRangeAsync(uw.Ref, h.RequestAborted);   // 두 버튼이 모두 꺼지면 읽음 표시도 함께 되돌린다(2026-11-28)
                var st = await rc.StateAsync(uw.Ref, h.RequestAborted);
                readTotal = st.Total; readCount = st.Read;
            }
            IReadOnlyList<string> done = item == MissionItem.Recite ? (day.RecitedThisWeek ? ["Recite"] : [])
                : day.Done.Where(d => d.Mission() == item.Mission()).Select(d => d.Code()).ToList();
            return Results.Ok(new MissionResponse(true, res.Added, day.SeasonPoints, done, [], res.Message, ReadTotal: readTotal, ReadCount: readCount));
        });

        g.MapPost("/quiz/attempts", async (QuizRequest r, MissionService s, FamilyTeamService f, HttpContext h) =>
        {
            var pid = (string)h.Items[ParticipantEndpointFilter.ParticipantKey]!;
            var res = await s.AnswerQuizAsync(pid, r.Date, r.ChoiceId, r.AnswerText, h.RequestAborted);
            var day = await s.GetDayAsync(pid, r.Date, h.RequestAborted);
            var finished = day.QuizState.Solved || day.QuizState.AttemptsUsed >= day.QuizState.MaxAttempts;
            int? correctChoice = null;
            if (finished && day.Quiz?.Format == QuizFormat.Choice) correctChoice = await s.CorrectChoiceAsync(day.Quiz.Id, h.RequestAborted);
            string? correctText = null;
            if (finished && !day.QuizState.Solved && day.Quiz is { Format: not QuizFormat.Choice }) correctText = await s.CorrectTextAsync(day.Quiz.Id, h.RequestAborted);
            return Results.Ok(new MissionResponse(res.Ok, res.Added, res.SeasonPoints, day.QuizState.Solved ? ["Quiz.Correct"] : [],
                res.NewMilestones, res.Added > 0 ? $"정답! +{res.Added}점 · 올해 총 {res.SeasonPoints:N0}점" : res.Message,
                res.Correct, day.QuizState.MaxAttempts - day.QuizState.AttemptsUsed, correctChoice, finished ? day.Quiz?.Explanation : null,
                await Family(f, pid, res.Added, h), CorrectText: correctText));
        });
    }

    /// <summary>점수를 받았을 때만 가족 단계를 검사한다(R-65 와 같이 0점이면 안 함).</summary>
    private static async Task<FamilyCelebration?> Family(FamilyTeamService f, string pid, int added, HttpContext h) =>
        added > 0 ? await f.CelebrationAsync(pid, added, h.RequestAborted) : null;

    private static async Task<IResult> Press(PressRequest r, Mission mission, MissionService s, FamilyTeamService f, HttpContext h, BibleMarkService? marks, ReadCardService? rc)
    {
        var pid = (string)h.Items[ParticipantEndpointFilter.ParticipantKey]!;
        var items = (r.Items ?? []).Select(TryParse).ToList();
        if (items.Count == 0) return Results.BadRequest(new { code = "NoItemSelected", message = "체크를 선택해 주세요." });   // R-23
        if (items.Any(i => i is null || i.Value.Mission() != mission)) return Results.BadRequest(new { code = "BadItem", message = "알 수 없는 항목이에요." });

        var added = 0;
        var milestones = new List<int>();
        MissionResult? last = null;
        foreach (var item in items.Select(i => i!.Value).Distinct())
        {
            last = await s.PressAsync(pid, item, r.Date, h.RequestAborted);
            if (!last.Ok) return Results.Ok(new MissionResponse(false, added, last.SeasonPoints, [], milestones, last.Message));
            added += last.Added;
            milestones.AddRange(last.NewMilestones);
        }
        var day = await s.GetDayAsync(pid, r.Date, h.RequestAborted);
        int? readTotal = null, readCount = null;
        if (mission == Mission.Word && marks is not null && rc is not null && day.Word is { } w && items.Any(i => i is MissionItem.WordMe or MissionItem.WordParent))
        {
            await marks.ReadRangeAsync(w.Ref, h.RequestAborted);   // 「혼자」 · 「부모님께」 중 하나만 눌러도 오늘 범위 전체가 읽음 표시된다(2026-11-28)
            var st = await rc.StateAsync(w.Ref, h.RequestAborted);
            readTotal = st.Total; readCount = st.Read;
        }
        var done = day.Done.Where(d => d.Mission() == mission).Select(d => d.Code()).ToList();
        var msg = added > 0 ? $"+{added}점! 올해 총 {day.SeasonPoints:N0}점" : last!.Message;
        return Results.Ok(new MissionResponse(true, added, day.SeasonPoints, done, milestones, msg, FamilyMilestone: await Family(f, pid, added, h), ReadTotal: readTotal, ReadCount: readCount));
    }

    /// <summary>
    /// 읽음 표시 카드의 큰 버튼(2026-11-28 사용자): 페이지 전체 절을 읽음 처리하고, 오늘 말씀 범위가 모두 읽음이 되면 「혼자 읽었어요」(+1점)가 자동으로 눌린다.
    /// 취소하면 읽음이 풀리고 「혼자」 · 「부모님께」 선택도 함께 꺼진다(점수도 함께 빠진다). 오늘 말씀이 아닌 날짜는 읽음만 바꾸고 점수는 건드리지 않는다.
    /// </summary>
    private static async Task<IResult> WordRead(WordReadRequest r, MissionService s, FamilyTeamService f, BibleMarkService marks, ReadCardService rc, HttpContext h)
    {
        var pid = (string)h.Items[ParticipantEndpointFilter.ParticipantKey]!;
        var ct = h.RequestAborted;
        var day = await s.GetDayAsync(pid, r.Date, ct);
        if (day.Word is not { } w) return Results.Ok(new MissionResponse(false, 0, day.SeasonPoints, [], [], "이날은 말씀이 없어요."));
        var range = r.Book is { } b && r.StartChapter is { } sc && r.StartVerse is { } sv && r.EndChapter is { } ec && r.EndVerse is { } ev
            ? new BibleRef(b, sc, sv, ec, ev) : w.Ref;
        if (!range.IsValid) return Results.BadRequest(new { code = "BadRange", message = "구절 범위를 확인해 주세요." });

        var added = 0;
        var milestones = new List<int>();
        string message = "";
        if (r.On)
        {
            await marks.ReadRangeAsync(range, ct);
            var st0 = await rc.StateAsync(w.Ref, ct);
            if (st0.Complete && !day.Done.Contains(MissionItem.WordMe))
            {
                var res = await s.PressAsync(pid, MissionItem.WordMe, r.Date, ct);
                if (res.Ok) { added = res.Added; milestones.AddRange(res.NewMilestones); message = res.Added > 0 ? $"+{res.Added}점! 올해 총 {res.SeasonPoints:N0}점" : res.Message; }
                else message = res.Message;
            }
        }
        else
        {
            await marks.UnreadRangeAsync(range, ct);
            // 읽음 표시를 취소하면 아래 두 버튼(혼자 · 부모님께)의 선택도 함께 꺼진다(2026-11-28 사용자)
            foreach (var item in new[] { MissionItem.WordMe, MissionItem.WordParent })
            {
                if (!day.Done.Contains(item)) continue;
                var res = await s.UndoAsync(pid, item, r.Date, ct);
                if (res.Ok) { added += res.Added; message = added < 0 ? $"취소했어요 · {added}점" : res.Message; }
                else message = res.Message;
            }
        }
        var fresh = await s.GetDayAsync(pid, r.Date, ct);
        var st = await rc.StateAsync(w.Ref, ct);
        var done = fresh.Done.Where(d => d.Mission() == Mission.Word).Select(d => d.Code()).ToList();
        return Results.Ok(new MissionResponse(true, added, fresh.SeasonPoints, done, milestones, message,
            FamilyMilestone: await Family(f, pid, Math.Max(0, added), h), ReadTotal: st.Total, ReadCount: st.Read));
    }

    private static string Msg(MissionResult r) => r.Ok && r.Added > 0 ? $"+{r.Added}점! 올해 총 {r.SeasonPoints:N0}점" : r.Message;

    private static MissionItem? TryParse(string code)
    {
        try { return MissionItemCodes.Parse(code); } catch (InvalidOperationException) { return null; }
    }
}

/// <summary>부서 결정 + 참여자 확인 + 위조 방지 토큰(헤더 RequestVerificationToken).</summary>
public sealed class ParticipantEndpointFilter(TenantResolver resolver, TenantContext tenant, MissionService missions, IAntiforgery antiforgery) : IEndpointFilter
{
    public const string ParticipantKey = "cb.userName";

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        if (!await antiforgery.IsRequestValidAsync(http)) return Results.BadRequest(new { code = "BadToken", message = "화면을 새로 고쳐 주세요." });
        var slug = http.Request.RouteValues["slug"] as string ?? "";
        var r = await resolver.ResolveAsync(http, slug);
        if (r == TenantResolution.NotFound) return Results.NotFound();
        if (r == TenantResolution.NotMember) return Results.Json(new { code = "NotApprovedMember", message = "아직 승인되지 않았어요" }, statusCode: 403);
        if (!tenant.Current.MissionEnabled) return Results.NotFound();   // R-150
        var pid = await missions.UserNameAsync(http.RequestAborted);
        if (pid is null) return Results.Json(new { code = "NotParticipant", message = "참여자만 미션을 할 수 있어요." }, statusCode: 403);
        http.Items[ParticipantKey] = pid;
        return await next(context);
    }
}
