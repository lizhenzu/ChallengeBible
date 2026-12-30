using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Prayer365;

/// <summary>
/// `/{slug}/prayer365` 자녀를 위한 365축복기도(ADR 0106, 확정 시안 365축복기도 ①): 오늘 기도문만(날짜 이동 없음).
/// 로그인한 승인 소속이면 역할 · 임시 부서와 상관없이 본다(R-316, ADR 0159). 손님은 로그인 창으로. [오늘 기도 했어요]는 하루 한 번(R-317).
/// </summary>
public class IndexModel(Prayer365Service prayers, TenantContext tenant, CommonPrayerService common) : PageModel, ITitled
{
    public string Title => "자녀를 위한 365축복기도";
    public string Slug => tenant.Current.Slug;
    /// <summary>임시 부서에는 참여자 목록 · 응원이 없다(R-383).</summary>
    public bool IsLobbyDept => tenant.IsLobby;
    public ChallengeBible.Infrastructure.Data.Prayer365 Item { get; private set; } = null!;
    public string MonthDay { get; private set; } = "";
    public DateOnly Today { get; private set; }
    public int Together { get; private set; }
    /// <summary>함께 기도한 어른(나 빼고) 수와 카드에 보일 앞 사람 이름(최대 3명).</summary>
    public int People { get; private set; }
    public IReadOnlyList<string> PeopleShown { get; private set; } = [];
    public int PeopleMore => Math.Max(0, People - PeopleShown.Count);
    public Prayer365Stats Stats { get; private set; } = null!;
    /// <summary>맨 아래 「함께 드리는 기도」 카드(글이 있는 갈래만).</summary>
    public IReadOnlyList<PrayerKind> Others { get; private set; } = [];
    [TempData] public string? Msg { get; set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!prayers.CanSee(User.IsPlatformAdmin())) return NotFound();
        Today = prayers.Today;
        MonthDay = Prayer365Service.Md(Today);
        Item = await prayers.GetAsync(MonthDay, ct);
        if (!tenant.IsAdmin && !User.IsPlatformAdmin()) await prayers.AddViewAsync(MonthDay, ct);   // 관리자가 연 것은 세지 않는다
        Together = await prayers.TogetherTodayAsync(ct);
        Stats = await prayers.MyStatsAsync(ct);
        Others = await common.AvailableAsync(ct);
        if (!tenant.IsLobby)
        {
            var me = User.UserName();
            var others = (await prayers.ParticipantsAsync("recent", ct)).Where(p => p.UserName != me).ToList();
            People = others.Count;
            PeopleShown = others.Take(3).Select(p => p.Name).Where(n => n.Length > 0).ToList();
        }
        return Page();
    }

    public async Task<IActionResult> OnPostPrayAsync(CancellationToken ct)
    {
        if (!prayers.CanSee(User.IsPlatformAdmin())) return NotFound();
        var added = await prayers.PrayAsync(Prayer365Service.Md(prayers.Today), ct);
        Msg = added ? "오늘 기도를 남겼어요. 함께해 주셔서 고마워요." : "오늘은 이미 기도를 남겼어요.";
        return Redirect($"/{Slug}/prayer365");
    }
}
