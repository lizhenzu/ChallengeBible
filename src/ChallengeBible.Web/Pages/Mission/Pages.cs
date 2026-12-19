using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;

namespace ChallengeBible.Web.Pages.Mission;

// 확정 시안: 말씀-미션홈 · 말씀-말씀미션 · 말씀-퀴즈미션 · 말씀-기도미션 · 말씀-암송미션

/// <summary>_MissionHead 모델.</summary>
public sealed record MissionHead(MissionPageBase Page, string Label, string Title, string? Ref, string? TitleEn = null, string? DateText = null);

/// <summary>_PickSection 모델: "어떻게 했나요?" 선택 구역(말씀 · 기도).</summary>
public sealed record PickSection(MissionPageBase Page, string No, string Title, ChallengeBible.Domain.Rules.Mission Mission, string Api);

/// <summary>_MissionNav 모델.</summary>
public sealed record MissionNav(MissionPageBase Page, string Current);

public class HomeModel(MissionService missions, TenantContext tenant, FamilyJoinService family, PersonalGiftService gifts, TeamGiftService teamGifts, BirthdayGiftService birthdays, NewcomerGiftService newcomers, ReadingGiftService readings, FamilyTeamService teams) : MissionPageBase(missions, tenant)
{
    /// <summary>가족팀 · 친구팀 선물 카드(확정 시안 가족팀-선물고르기 ①).</summary>
    public IReadOnlyList<TeamGiftView> TeamGifts { get; private set; } = [];
    /// <summary>생일 선물 카드(확정 시안 생일-선물 ①, R-288).</summary>
    public IReadOnlyList<BirthdayGiftView> Birthdays { get; private set; } = [];
    /// <summary>"내 선물" 카드 · 100점 창(확정 시안 말씀-선물고르기 ① · ②, R-285). 참여자가 아니면 null.</summary>
    public GiftWallet? Gift { get; private set; }
    public override string Title => "미션 홈";
    /// <summary>맨 아래 가족팀 입구(ADR 0083). 쓸 수 없거나 참여자가 아니면 null.</summary>
    public FamilyEntry? Family { get; private set; }
    public IReadOnlyList<(DateOnly Date, int Points)> Week { get; private set; } = [];
    public int? NextMilestone { get; private set; }
    public DateOnly SeasonStart { get; private set; }

    /// <summary>`?month=yyyy-MM` 달력에 보일 달(없으면 보고 있는 날의 달).</summary>
    [BindProperty(SupportsGet = true)] public string? Month { get; set; }
    public DateOnly FirstOfMonth { get; private set; }
    public IReadOnlyList<DayScore> MonthDays { get; private set; } = [];
    public IReadOnlySet<DateOnly> CompleteDates { get; private set; } = new HashSet<DateOnly>();
    public int Streak { get; private set; }

    /// <summary>우리 가족 · 친구팀 카드(시안 민트 홈): 내가 든 팀. 없으면 null.</summary>
    public FamilyHome? Team { get; private set; }
    /// <summary>팀이 없을 때 맨 위 「가족팀 초대가 왔어요」 배너 — 오늘 「다음에 할래요」를 누른 초대는 뺀다(R-212).</summary>
    public IReadOnlyList<FamilyReceivedInvite> Invites { get; private set; } = [];
    /// <summary>맨 위 알림 띠(합류 신청 · 받은 초대 · 신청 대기 · 결과) — 처리할 게 없으면 비어 있다(2026-11-28 시안 JoinA).</summary>
    public JoinBand Band { get; private set; } = JoinBand.Empty;
    /// <summary>가족팀에 들어갈 수 있는 역할인지(교사 · 임원 제외). 팀 없을 때 홍보 카드 판단.</summary>
    public bool FamilyCanJoin { get; private set; }
    /// <summary>친구팀을 만들 수 있는 학생인지(홍보 카드 「친구팀 만들기」).</summary>
    public bool FamilyIsStudent { get; private set; }
    /// <summary>학부모 — 「자녀 미션 보기」 카드(홈에서 옮겨 옴, 2026-11-27).</summary>
    public bool IsGuardian => Tenant.Has(ChallengeBible.Infrastructure.Data.Roles.Guardian);

    protected override async Task LoadMoreAsync(CancellationToken ct)
    {
        Family = await family.EntryAsync(ct);
        if (UserName is not null && Family is not null)
        {
            Team = await teams.MyFamilyAsync(ct);
            var kind = UserRole.KindOf(Tenant.RoleCode);
            FamilyCanJoin = UserRole.CanJoinFamily(kind);
            FamilyIsStudent = kind == UserRoleKind.Student;
            if (Team is null) Invites = (await family.StateAsync(ct)).Invites.Where(i => !i.SnoozedToday).ToList();
            Band = await family.BandAsync(ct);
        }
        Gift = UserName is null ? null : await gifts.WalletAsync(ct);
        if (UserName is not null)
        {
            await teamGifts.EnsureAsync(ct);   // 팀이 단계를 넘었으면 선물이 생긴다(ADR 0094 F)
            TeamGifts = await teamGifts.MineAsync(ct);
            await birthdays.EnsureAsync(ct);   // 생일 30일 전이 되면 생일 선물이 생긴다(ADR 0094 D)
            await newcomers.EnsureAsync(ct);   // 새친구가 출석 4번을 채우면 새친구 · 전도 선물(ADR 0094 C)
            await readings.EnsureAsync(ct);   // 성경을 다 읽으면 완독 선물(ADR 0094 E)
            Birthdays = (await birthdays.MineAsync(ct)).Where(g => g.Kind != ChallengeBible.Infrastructure.Data.GiftKinds.Birthday).ToList();   // 생일 선물은 부서 홈으로 옮겼다(ADR 0123)
        }
        // "누가 선물 받나요"는 2026-11-18 부서 홈으로 옮겼다(미션 · 개인 선물을 함께 보여 주는 통합 카드, R-297)
        Week = UserName is { } p ? await Missions.RecentDaysAsync(p, Day, ct) : [];
        NextMilestone = MissionService.NextMilestone(Data!.Rules, Data.SeasonPoints);
        SeasonStart = await Missions.SeasonStartAsync(Data.Today.Year, ct);

        FirstOfMonth = DateOnly.TryParseExact(Month + "-01", "yyyy-MM-dd", out var m) ? m : new DateOnly(Day.Year, Day.Month, 1);
        if (FirstOfMonth > LastPreviewMonth) FirstOfMonth = LastPreviewMonth;
        if (UserName is { } pid)
        {
            MonthDays = await Missions.MonthAsync(pid, FirstOfMonth.Year, FirstOfMonth.Month, ct);
            // 최근 7일 막대의 "네 가지 다 한 날" 표시: 보고 있는 날의 달과 그 앞 달에서 찾는다
            var dayMonth = new DateOnly(Day.Year, Day.Month, 1);
            var complete = new HashSet<DateOnly>();
            foreach (var first in new[] { dayMonth, dayMonth.AddMonths(-1) })
            {
                var days = first == FirstOfMonth ? MonthDays : await Missions.MonthAsync(pid, first.Year, first.Month, ct);
                foreach (var s in days.Where(s => s.Complete)) complete.Add(s.Date);
            }
            CompleteDates = complete;
            Streak = await Missions.StreakAsync(pid, Data.Today, ct);
        }
    }

    public DayScore? ScoreOf(DateOnly d) => MonthDays.FirstOrDefault(s => s.Date == d);

    /// <summary>일요일부터 시작하는 6주 42칸.</summary>
    public IEnumerable<DateOnly> Cells()
    {
        var start = FirstOfMonth.AddDays(-(int)FirstOfMonth.DayOfWeek);
        return Enumerable.Range(0, 42).Select(i => start.AddDays(i));
    }

    public bool HasPrevMonth => FirstOfMonth > new DateOnly(SeasonStart.Year, SeasonStart.Month, 1);
    /// <summary>미리 볼 수 있는 마지막 달: 오늘 달부터 12개월 뒤까지(오늘 이후는 보기만, 2026-11-04).</summary>
    public DateOnly LastPreviewMonth => new DateOnly(Data!.Today.Year, Data.Today.Month, 1).AddMonths(12);
    public bool HasNextMonth => FirstOfMonth < LastPreviewMonth;

    /// <summary>미션 홈 주소: 보는 날(`date`)과 달력 달(`month`)을 함께 싣는다.</summary>
    public string HomeUrl(DateOnly? date = null, DateOnly? month = null)
    {
        var d = date ?? Day;
        var q = new List<string>();
        if (d != Data!.Today) q.Add($"date={d:yyyy-MM-dd}");
        if (month is DateOnly mm) q.Add($"month={mm:yyyy-MM}");
        return $"/{Slug}/word-mission" + (q.Count == 0 ? "" : "?" + string.Join("&", q));
    }
}

public class WordModel(MissionService missions, TenantContext tenant, BibleTextService bible, ReadCardService readCard) : MissionPageBase(missions, tenant)
{
    public override string Title => "말씀 미션";

    /// <summary>02 성경 읽기에 먼저 보여 줄 첫 구절(개역개정, 2026-11-03 사용자). 본문이 없으면 null — "읽으러 가기" 버튼만.</summary>
    public VerseLine? FirstVerse { get; private set; }

    /// <summary>읽음 표시 카드(2026-11-28): 오늘 말씀 범위의 읽은 절 수.</summary>
    public ReadCardInfo Card { get; private set; } = new(0, 0, false);

    protected override async Task LoadMoreAsync(CancellationToken ct)
    {
        if (Data!.Word is not { } w) return;
        var r = w.Ref;
        var st = await readCard.StateAsync(r, ct);
        Card = new ReadCardInfo(st.Total, st.Read, UserName is not null);
        FirstVerse = (await bible.RangeAsync(r with { EndChapter = r.StartChapter, EndVerse = r.StartVerse }, [Infrastructure.Data.BibleTranslation.Krv], ct)).FirstOrDefault();
    }
}

public class QuizModel(MissionService missions, TenantContext tenant) : MissionPageBase(missions, tenant)
{
    public override string Title => "퀴즈 미션";
    public int? CorrectChoiceId { get; private set; }
    /// <summary>주관식을 두 번 다 틀려 끝났을 때 알려 줄 정답 글.</summary>
    public string? CorrectText { get; private set; }

    /// <summary>
    /// 옛 사이트(DailyMission4 Quiz)와 같게: 문제 글이 "배경 … (줄 바꿈)Q. 질문" 모양이면 배경과 질문을 가르고 앞머리 표식을 뗀다.
    /// 표식(Q. · Q) · 질문. · [문제])이 줄 맨 앞에 없으면 배경은 비우고 전체가 질문.
    /// </summary>
    public static (string Bg, string Q) SplitQuestion(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return ("", "");
        var text = raw.Replace("\r\n", "\n").Trim();
        var idx = new[] { "\nQ.", "\nQ)", "\n질문.", "\n[문제]" }.Select(m => text.IndexOf(m, StringComparison.Ordinal)).Where(p => p >= 0).DefaultIfEmpty(-1).First();
        if (idx < 0) return ("", text);
        var q = text[idx..].Trim();
        foreach (var m in new[] { "Q.", "Q)", "질문.", "[문제]" })
            if (q.StartsWith(m, StringComparison.Ordinal)) { q = q[m.Length..].Trim(); break; }
        return (text[..idx].Trim(), q);
    }

    protected override async Task LoadMoreAsync(CancellationToken ct)
    {
        var s = Data!.QuizState;
        if (Data.Quiz is { Format: Infrastructure.Data.QuizFormat.Choice } q && (s.Solved || s.AttemptsUsed >= s.MaxAttempts))
            CorrectChoiceId = await Missions.CorrectChoiceAsync(q.Id, ct);
        else if (Data.Quiz is { } t && t.Format != Infrastructure.Data.QuizFormat.Choice && !s.Solved && s.AttemptsUsed >= s.MaxAttempts)
            CorrectText = await Missions.CorrectTextAsync(t.Id, ct);
    }
}

public class PrayerModel(MissionService missions, TenantContext tenant, BibleTextService bible) : MissionPageBase(missions, tenant)
{
    public override string Title => "기도 미션";

    /// <summary>오늘의 성경 본문(개역개정, 시안: 01 오늘의 성경 본문 · 본문 보기).</summary>
    public IReadOnlyList<VerseLine> Verses { get; private set; } = [];

    protected override async Task LoadMoreAsync(CancellationToken ct)
    {
        if (Data!.Prayer is { } p) Verses = await bible.RangeAsync(p.Ref, [Infrastructure.Data.BibleTranslation.Krv], ct);
    }

    private static readonly System.Text.RegularExpressions.Regex NameSlot = new(@"\{이름\}(\([^()]{1,3}\))?");

    /// <summary>
    /// R-32(0054): 기도문의 {이름} 자리는 이름 대신 "○○"로 강조해 보여 준다 — 나도, 다른 사람도 위해 드리는 기도라서.
    /// 바로 뒤 조사 표시(예: "(이)")도 함께 강조하고, 원본에서 온 ** 강조 표시는 지운다.
    /// </summary>
    /// <summary>
    /// 보여 줄 문단(0054): 원본 기도문은 "○○(이)가 …"(다른 사람) 판과 "제가 …"(나) 판이 함께 있어서,
    /// 이름 자리가 있는 문단이 있으면 그것만 보여 준다. 없으면 모두.
    /// </summary>
    public static IReadOnlyList<string> Shown(IReadOnlyList<string> paragraphs) =>
        paragraphs.Any(p => p.Contains("{이름}")) ? paragraphs.Where(p => p.Contains("{이름}")).ToList() : paragraphs;

    // 빈 줄(줄바꿈 둘 이상)은 반 줄 빈칸으로 — "하나님," 아래 · "예수님의 이름으로" 위 큰 빈칸을 줄인다(2026-11-03 사용자)
    private static readonly System.Text.RegularExpressions.Regex BlankLines = new(@"\r?\n[ \t]*(\r?\n[ \t]*)+");
    private const string HalfGap = "<span class=\"half\" aria-hidden=\"true\"></span>";

    // 맨 끝 "아멘"은 다음 줄 오른쪽에(2026-11-03 사용자)
    private static readonly System.Text.RegularExpressions.Regex Amen = new(@"\s*(아멘[!.~]*)\s*$");

    public static Microsoft.AspNetCore.Html.IHtmlContent Paragraph(string text) =>
        new Microsoft.AspNetCore.Html.HtmlString(Amen.Replace(NameSlot.Replace(
            System.Net.WebUtility.HtmlEncode(BlankLines.Replace(text.Replace("**", "").Trim(), "\u0001")), m => $"<b class=\"nm\"><i>○○</i>{m.Groups[1].Value}</b>")
            .Replace("\u0001", HalfGap), "<span class=\"amen\">$1</span>"));
}

public class ReciteModel(MissionService missions, TenantContext tenant, BibleTextService bible) : MissionPageBase(missions, tenant)
{
    public override string Title => "암송 미션";

    /// <summary>외울 구절 본문(개역개정, 시안: 01 외울 구절).</summary>
    public IReadOnlyList<VerseLine> Verses { get; private set; } = [];

    protected override async Task LoadMoreAsync(CancellationToken ct)
    {
        if (Data!.Recite is { } v) Verses = await bible.RangeAsync(v.Ref, [Infrastructure.Data.BibleTranslation.Krv], ct);
    }
}
