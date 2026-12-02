using ChallengeBible.Domain.Rules;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Admin;

/// <summary>
/// `/{slug}/admin/gifts?t=orders|list|ours|money|cost` 선물 처리(구매 · 전달, 확정 시안 관리-선물처리) + 부서 선물 설정(확정 시안 관리-선물, ADR 0094): ① 선물 목록(공통 숨기기 R-276) ② 우리 부서 상품(공통에 올리기 R-277)
/// ③ 금액 · 점수(R-280 · R-283 · R-286 · R-288 · R-289) ④ 총비용 · 엑셀(확정 시안 선물-총비용, R-294). 부서 관리자만, 임시 부서는 없음.
/// </summary>
[TenantRoles(Roles.TenantAdmin)]
public class GiftsModel(DeptGiftService gifts, GiftCatalogService catalog, GiftOrderService orders, TeamGiftService teamGifts, GiftCostService cost, BirthdayGiftService birthdays, NewcomerGiftService newcomers, ReadingGiftService readings, TenantContext tenant, CopyGiftService copies, RuleService ruleSet, TimeProvider time) : PageModel, ITitled
{
    public string Title => Tab switch { "list" => "공통 상품", "ours" => "부서 상품", "money" => "금액 · 점수", "cost" => "총비용", _ => "선물 처리(구매)" };

    /// <summary>
    /// 선물 설정 화면 4개(2026-11-21 사용자, 확정 시안 선물분리): `/admin/gifts/common` · `/ours` · `/money` · `/cost` — 관리 ☰ "선물 설정".
    /// `/admin/gifts` 는 선물 처리만(일반 ☰ "생일" 묶음). 예전 `?t=list` 같은 주소는 새 주소로 보낸다.
    /// </summary>
    [FromRoute(Name = "view")] public string? View { get; set; }
    public static string? ViewOf(string? tab) => tab switch { "list" => "common", "ours" => "ours", "money" => "money", "cost" => "cost", _ => null };
    private static string? TabOf(string? view) => view switch { "common" => "list", "ours" => "ours", "money" => "money", "cost" => "cost", _ => null };
    /// <summary>선물 처리면 일반 ☰ 머리말, 설정 화면이면 관리 ☰ 머리말.</summary>
    public bool OrdersView => Tab == "orders";
    public TenantContext Tenant => tenant;

    [BindProperty(SupportsGet = true, Name = "t")] public string? Tab { get; set; }
    [BindProperty(SupportsGet = true, Name = "v")] public string? Show { get; set; }
    [BindProperty(SupportsGet = true, Name = "q")] public string? Q { get; set; }
    [BindProperty(SupportsGet = true, Name = "p")] public string? Band { get; set; }
    [BindProperty(SupportsGet = true, Name = "n")] public int Take { get; set; } = GiftCatalogService.PageSize;
    [BindProperty(SupportsGet = true, Name = "ok")] public string? Ok { get; set; }
    [BindProperty] public DeptGiftMoneyInput Money { get; set; } = new();
    /// <summary>선물 처리 탭의 칩: buy 살 것 · give 줄 것 · done 받음 · cancel 취소.</summary>
    [BindProperty(SupportsGet = true, Name = "s")] public string? Step { get; set; }
    /// <summary>방금 링크를 만든 생일 선물(위에 링크 상자를 보인다).</summary>
    [BindProperty(SupportsGet = true, Name = "link")] public long? LinkId { get; set; }
    /// <summary>[새 링크]로 방금 바꾼 링크(팝업에 "예전 링크는 막혔어요").</summary>
    [BindProperty(SupportsGet = true, Name = "new")] public bool LinkFresh { get; set; }
    /// <summary>링크 팝업의 부모님 안내글(확정 시안 생일링크-부모안내 ②).</summary>
    public string? ShareText { get; private set; }
    /// <summary>[전도한 아이 고르기] 팝업: 새친구 명부 번호 · 찾는 이름.</summary>
    [BindProperty(SupportsGet = true, Name = "pick")] public int? PickId { get; set; }
    /// <summary>오늘 할 일에서 [선물 처리로 이동]으로 온 건(그 줄을 강조, 2026-11-16).</summary>
    [BindProperty(SupportsGet = true, Name = "hit")] public long? Hit { get; set; }
    [BindProperty(SupportsGet = true, Name = "q2")] public string? PickQ { get; set; }
    public IReadOnlyList<InvitePending> Pending { get; private set; } = [];
    public InvitePending? PickFor { get; private set; }
    public IReadOnlyList<InviteCandidate> Candidates { get; private set; } = [];
    public IReadOnlyList<GiftOrderRow> Orders { get; private set; } = [];
    /// <summary>목록 선물의 이력(타임라인 · 링크 보냄 · 취소한 날).</summary>
    public Dictionary<long, List<GiftLogRow>> Logs { get; private set; } = [];
    public DateOnly Today { get; private set; }
    public int NewcomerVisits { get; private set; }
    public TimeZoneInfo Tz => TimeZoneInfo.FindSystemTimeZoneById(tenant.Current.TimeZoneId);
    public IReadOnlyList<GiftLogRow> LogsOf(GiftOrderRow o) => Logs.GetValueOrDefault(o.Id) ?? [];
    public bool LinkSent(GiftOrderRow o) => LogsOf(o).Any(l => l.Action == GiftActions.Link);
    /// <summary>타임라인 단계(GiftTimeline, 할 일 화면과 같은 규칙).</summary>
    public IReadOnlyList<TimelineStep> StepsOf(GiftOrderRow o) => GiftTimeline.Build(o.Kind, o.State, o.NoAccount, o.CreatedUtc, o.PickedUtc, LogsOf(o), time.GetUtcNow().UtcDateTime, TodoService.LateDays);
    public DateOnly LocalDate(DateTime utc) => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Tz));
    /// <summary>도착한 건(?hit=, 챙길 아이에서 왔어요).</summary>
    public GiftOrderRow? HitRow => Hit is long h ? Orders.FirstOrDefault(o => o.Id == h) : null;
    public int Left => OrderCounts.Pick + OrderCounts.Buy + OrderCounts.Give;

    /// <summary>
    /// 선물 한 건 → 통합 카드(_CareGiftCard, 2026-12-02 확정 2안)의 값. 헤더 색: 기한 지남 · 3일 넘게 안 산 건 빨강, 끝난 건(전달 · 취소) 회색, 나머지 청록.
    /// 도착한 건(?hit=)은 펼치고 같은 칸의 다른 건은 흐리게.
    /// </summary>
    public (TodoItem Item, CareCtx Ctx) CardOf(GiftOrderRow o)
    {
        var expired = o.State == GiftStates.Expired;
        var gone = o.State is GiftStates.Cancelled or GiftStates.Skipped;
        var cancelAt = gone ? LogsOf(o).Where(l => l.Action is GiftActions.Cancel or GiftActions.Skip).OrderByDescending(l => l.AtUtc).FirstOrDefault() : null;
        var tail = o.State switch
        {
            GiftStates.Picked => o.PickedUtc is { } pu ? $"{CareFmt.Md(LocalDate(pu))} 고름" : null,
            GiftStates.Purchased => o.PurchasedUtc is { } bu ? $"{CareFmt.Md(LocalDate(bu))} 구매" : null,
            GiftStates.Delivered => o.DeliveredUtc is { } du ? $"{CareFmt.Md(LocalDate(du))} 전달" : null,
            _ => null,
        };
        (string Text, bool Late)? pill = o.State switch
        {
            GiftStates.Open or GiftStates.Expired => CareFmt.PickPill(o.OpenUntil, expired, Today),
            GiftStates.Purchased => (CareFmt.GivePill(Today), false),
            GiftStates.Delivered => ("전달함", false),
            GiftStates.Cancelled => ("취소" + (cancelAt is { } ca ? " · " + CareFmt.Md(LocalDate(ca.AtUtc)) : ""), false),
            GiftStates.Skipped => ("건너뜀" + (cancelAt is { } sa ? " · " + CareFmt.Md(LocalDate(sa.AtUtc)) : ""), false),
            _ => null,
        };
        var stale = o.State == GiftStates.Picked && o.PickedUtc is { } pk && (time.GetUtcNow().UtcDateTime - pk).TotalDays >= TodoService.LateDays;
        var late = stale || pill?.Late == true;
        var name = o.Unassigned ? $"{o.Who}(새친구)를 데려온 아이" : o.Who;
        var isHit = Hit == o.Id;
        var item = new TodoItem(TodoKinds.Gift, "gift", "", name, null)
        {
            Headline = name, GiftKind = o.Kind, Step = CareFmt.StepOf(o.State), ItemName = o.ItemName,
            Price = o.State is GiftStates.Open or GiftStates.Expired ? o.MaxAmount : o.Price, OpenUntil = o.OpenUntil, Expired = expired, NoAccount = o.NoAccount,
            Cond = CareFmt.Cond(o, NewcomerVisits, tail), CoupangUrl = o.CoupangUrl, Steps = gone ? [] : StepsOf(o), GiftId = o.Id, Status = late ? "late" : null,
        };
        var ctx = new CareCtx("process", Slug, Step ?? GiftOrderService.Pick, $"g{o.Id}", isHit, Hit is not null && !isHit,
            Doing: o.State switch { GiftStates.Delivered => $"{o.ItemName} · 전달함", GiftStates.Cancelled or GiftStates.Skipped => o.ItemName.Length > 0 ? o.ItemName : CareFmt.BadgeText(o.Kind), _ => null },
            Pill: pill?.Text, PillLate: pill?.Late == true, Tone: gone || o.State == GiftStates.Delivered ? "wait" : late ? "late" : "go",
            DetailHref: $"/{Slug}/admin/gifts/{o.Id}", State: o.State);
        return (item, ctx);
    }

    /// <summary>전도한 아이를 정하지 못한 새친구 → 같은 틀의 카드(확정 시안 전도-선물 ①).</summary>
    public (TodoItem Item, CareCtx Ctx) PendingCard(InvitePending pd)
    {
        var item = new TodoItem(TodoKinds.Newcomer, "gift", "", $"새친구 {pd.NewcomerName}", null)
        {
            Headline = $"새친구 {pd.NewcomerName}", Sub = "전도한 아이를 골라 주세요",
            Info = [("적힌 이름", $"\"{pd.Written}\" · {(pd.Same == 0 ? "명부에 같은 이름의 학생이 없어요" : $"명부에 같은 이름이 {pd.Same}명이에요")}")],
            Href = $"/{Slug}/admin/gifts?s=pick&pick={pd.NewcomerId}#n{pd.NewcomerId}", HrefLabel = "전도한 아이 고르기",
        };
        return (item, new CareCtx("process", Slug, GiftOrderService.Pick, $"n{pd.NewcomerId}", Dim: Hit is not null, Doing: "전도한 아이를 골라 주세요"));
    }
    public GiftOrderCounts OrderCounts { get; private set; } = new(0, 0, 0, 0);

    /// <summary>총비용 탭: 기간 year · month · last · custom(from ~ to, yyyy-MM-dd).</summary>
    [BindProperty(SupportsGet = true, Name = "per")] public string? Per { get; set; }
    [BindProperty(SupportsGet = true, Name = "from")] public string? From { get; set; }
    [BindProperty(SupportsGet = true, Name = "to")] public string? To { get; set; }
    public GiftCostSummary? Cost { get; private set; }
    public IReadOnlyList<GiftCostLine> CostLines { get; private set; } = [];

    public IReadOnlyList<DeptGiftRow> Rows { get; private set; } = [];
    public bool More { get; private set; }
    public DeptGiftCounts Counts { get; private set; } = new(0, 0, 0);
    public IReadOnlyList<DeptGiftRow> Ours { get; private set; } = [];
    public GiftRules Rules { get; private set; } = GiftRules.Default;
    public Dictionary<string, string> Errors { get; private set; } = [];
    public string? Message { get; private set; }

    private string Slug => tenant.Current.Slug;
    private string Me => User.UserName()!;

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (View is null && ViewOf(Tab) is { } moved)   // 예전 주소 → 새 화면(저장해 둔 링크가 깨지지 않게)
        {
            var qs = string.Join("&", Request.Query.Where(k => k.Key != "t").Select(k => $"{k.Key}={Uri.EscapeDataString(k.Value.ToString())}"));
            return Redirect($"/{Slug}/admin/gifts/{moved}" + (qs.Length > 0 ? "?" + qs : ""));
        }
        Tab = TabOf(View) ?? "orders";   // 선물 처리 · 설정 화면은 주소로 정한다
        Message = Ok switch
        {
            "money" => "저장했어요. 앞으로 생기는 선물부터 적용돼요.", "shared" => "공통에 올렸어요. 이제 모든 부서에 보여요.",
            "Purchase" => "구매 완료로 옮겼어요.", "Deliver" => "전달 완료로 옮겼어요.", "Undo" => "전달 완료를 취소했어요. 구매 완료로 돌아갔어요.", "cancel" => "선물을 취소하고 점수를 돌려줬어요.",
            "reopen" => "다시 열었어요. 7일 동안 고를 수 있어요.", "skip" => "건너뛰었어요. 취소한 건에서 볼 수 있어요.", "unskip" => "건너뛰기를 되돌렸어요.", "assign" => "전도 선물을 만들었어요. [링크 복사]로 보내 주세요.",
            "bad" => "이미 바뀐 선물이에요. 목록을 다시 확인해 주세요.", "lastyear" => "지난해 선물은 되돌릴 수 없어요.", _ => null,
        };
        await LoadAsync(fillMoney: true, ct);
        if (LinkId is long lid && await birthdays.ShareAsync(Me, lid, ct) is { } sh) ShareText = BirthdayGiftService.ShareText(sh.View, LinkUrl(sh.Token), sh.Linked);
        return Page();
    }

    private async Task LoadAsync(bool fillMoney, CancellationToken ct)
    {
        Rules = await gifts.RulesAsync(ct);
        if (Tab == "orders")
        {
            await teamGifts.EnsureAsync(ct);   // 팀 선물 생김 · 기한 지남(ADR 0094 F)
            await birthdays.EnsureAsync(ct);   // 생일 선물 생김 · 기한 지남(ADR 0094 D)
            await newcomers.EnsureAsync(ct);   // 새친구 · 전도 선물 생김(ADR 0094 C, 정한 것 15)
            await readings.EnsureAsync(ct);   // 완독 선물 생김 · 기한 지남(ADR 0094 E, 정한 것 16)
            await copies.EnsureAsync(ct);   // 필사 완필 선물 생김 · 기한 지남(ADR 0099)
            // 기본 칸 = 선물 선택 전(디자인 캔버스 대지 01 3-2)
            Step = Step is GiftOrderService.Buy or GiftOrderService.Give or GiftOrderService.Done or GiftOrderService.Cancel ? Step : GiftOrderService.Pick;
            OrderCounts = await orders.CountsAsync(ct);
            Orders = await orders.ListAsync(Step, ct: ct);
            Logs = await orders.LogsAsync(Orders.Select(o => o.Id).ToList(), ct);
            Today = cost.Today;
            NewcomerVisits = (await ruleSet.ForDateAsync(Today, ct)).Gifts.NewcomerVisits;
            if (Step == GiftOrderService.Pick)   // 링크 안 보낸 건 먼저(같으면 기한 순)
                Orders = Orders.OrderBy(o => BirthdayGiftService.LinkKinds.Contains(o.Kind) && !LinkSent(o) ? 0 : 1).ThenBy(o => o.OpenUntil ?? DateOnly.MaxValue).ThenBy(o => o.Id).ToList();
            if (Hit is long h && Orders.Any(o => o.Id == h))   // 도착한 건을 맨 위로(대지 02)
                Orders = Orders.OrderBy(o => o.Id == h ? 0 : 1).ToList();
            if (Step == GiftOrderService.Pick)
            {
                Pending = await newcomers.PendingAsync(ct);
                OrderCounts = OrderCounts with { Pick = OrderCounts.Pick + Pending.Count };
                PickFor = Pending.FirstOrDefault(p => p.NewcomerId == PickId);
                if (PickFor is not null) Candidates = await newcomers.CandidatesAsync(PickFor.NewcomerId, PickQ, ct);
            }
        }
        else if (Tab == "list")
        {
            Take = Math.Clamp(Take, GiftCatalogService.PageSize, 2000);
            var band = Platform.GiftsModel.Bands.FirstOrDefault(b => b.Key == (Band ?? ""));
            Show = Show is "shown" or "hidden" ? Show : "all";
            (Rows, More, Counts) = await gifts.ListAsync(Show, Q, band.Min, band.Max, Take, ct);
        }
        else if (Tab == "ours") Ours = await gifts.OursAsync(ct);
        else if (Tab == "cost")
        {
            Take = Request.Query.ContainsKey("n") ? Math.Clamp(Take, GiftCostService.PageSize, 2000) : GiftCostService.PageSize;
            (Cost, CostLines, More) = await cost.DeptAsync(GiftCostService.Period(Per, From, To, cost.Today), Take, ct);
        }
        else if (fillMoney)
        {
            var m = await gifts.MoneyAsync(ct);
            static string? F(int? n) => n?.ToString("N0");
            Money = new DeptGiftMoneyInput
            {
                PersonalCap = F(m.PersonalCap), NewcomerMin = F(m.NewcomerMin), NewcomerMax = F(m.NewcomerMax), InviteMin = F(m.InviteMin), InviteMax = F(m.InviteMax),
                BirthdayMin = F(m.BirthdayMin), BirthdayMax = F(m.BirthdayMax),
                RateCredits = m.Rates.Select(r => (string?)r.Credits.ToString("N0")).ToList(), RateAmounts = m.Rates.Select(r => (string?)r.Amount.ToString("N0")).ToList(),
                Reading = m.Reading.Select(F).ToList(),
            };
        }
    }

    /// <summary>총비용 [엑셀로 받기](.xlsx, 시트 합계 · 받은 선물).</summary>
    public async Task<IActionResult> OnGetExcelAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        var p = GiftCostService.Period(Per, From, To, cost.Today);
        return File(await cost.DeptExcelAsync(p, ct), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", GiftCostService.FileName(tenant.Current.Name, p));
    }

    /// <summary>선물 처리 목록의 [샀어요] · [줬어요] · [되돌리기](R-293). 처리한 뒤 같은 칩으로 돌아간다.</summary>
    public async Task<IActionResult> OnPostMoveAsync(long id, string act, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        var e = act is GiftActions.Purchase or GiftActions.Deliver or GiftActions.Undo ? await orders.MoveAsync(Me, id, act, ct) : GiftOrderError.BadState;
        if (e == GiftOrderError.NotFound) return NotFound();
        return Redirect($"/{Slug}/admin/gifts?s={Step ?? GiftOrderService.Pick}&ok={(e == GiftOrderError.None ? act : "bad")}");
    }

    /// <summary>기한 지난 팀 선물 [다시 열기](R-291).</summary>
    public async Task<IActionResult> OnPostReopenAsync(long id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        var ok = await teamGifts.ReopenAsync(Me, id, ct);
        return Redirect($"/{Slug}/admin/gifts?s={GiftOrderService.Pick}&ok={(ok ? "reopen" : "bad")}");
    }

    /// <summary>생일 선물 [링크 복사](없으면 만듦) · [새 링크](옛 링크는 막힘, R-287).</summary>
    public async Task<IActionResult> OnPostLinkAsync(long id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        var token = await birthdays.LinkAsync(Me, id, false, ct);
        return Redirect($"/{Slug}/admin/gifts?s={Step ?? GiftOrderService.Pick}" + (token is null ? "&ok=bad" : $"&link={id}" + "") + $"#g{id}");
    }

    /// <summary>팝업에서 카톡 · 복사를 했을 때 「링크 보냄」 기록(JSON, 2026-12-02 사용자).</summary>
    public async Task<IActionResult> OnPostSentAsync(long id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        return await birthdays.MarkSentAsync(Me, id, ct) ? new JsonResult(new { ok = true }) : NotFound();
    }

    /// <summary>전도한 아이 고르기 [이 아이에게 선물].</summary>
    public async Task<IActionResult> OnPostAssignAsync(int newcomer, int person, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        var ok = await newcomers.AssignAsync(Me, newcomer, person, ct);
        return Redirect($"/{Slug}/admin/gifts?s={GiftOrderService.Pick}&ok={(ok ? "assign" : "bad")}");
    }

    public static string LinkTitle(string kind) => kind switch { GiftKinds.Newcomer => "새친구 선물", GiftKinds.Invite => "전도 선물", GiftKinds.Reading => "완독 선물", GiftKinds.Copy => "완필 선물", _ => "생일 선물" };
    /// <summary>받침이 있으면 "을", 없으면 "를"(고성윤을 · 김하나를).</summary>
    public static string Obj(string name) => name.Length > 0 && name[^1] is >= '가' and <= '힣' && (name[^1] - '가') % 28 != 0 ? name + "을" : name + "를";
    public string LinkUrl(string token) => $"{Request.Scheme}://{Request.Host}/gift/{token}";

    /// <summary>① 공통 상품 숨기기 · 보이기(스위치를 누르면 바로).</summary>
    public async Task<IActionResult> OnPostHideAsync(int id, bool hide, CancellationToken ct)
    {
        if (tenant.IsLobby || !await gifts.SetHiddenAsync(Me, id, hide, ct)) return NotFound();
        return Redirect($"/{Slug}/admin/gifts/common?v={Uri.EscapeDataString(Show ?? "all")}&q={Uri.EscapeDataString(Q ?? "")}&p={Band}#g{id}");
    }

    /// <summary>② 공통에 올리기(R-277, 승인 없이 바로).</summary>
    public async Task<IActionResult> OnPostShareAsync(int id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        var r = await catalog.ShareAsync(GiftEditor.Dept(Me, tenant.Current.Id), id, ct);
        return r == GiftItemError.None ? Redirect($"/{Slug}/admin/gifts/ours?ok=shared") : NotFound();
    }

    /// <summary>③ 금액 · 점수 저장. 틀린 칸이 있으면 아무것도 저장하지 않고 쓴 값을 그대로 보인다.</summary>
    public async Task<IActionResult> OnPostMoneyAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        Tab = "money"; View = "money";
        Errors = await gifts.SaveMoneyAsync(Me, Money, ct);
        if (Errors.Count == 0) return Redirect($"/{Slug}/admin/gifts/money?ok=money");
        await LoadAsync(fillMoney: false, ct);
        return Page();
    }

    public string Err(string k) => Errors.GetValueOrDefault(k) ?? "";
    public string Url(string? v = null, int? n = null) => $"/{Slug}/admin/gifts/common?v={v ?? Show}&q={Uri.EscapeDataString(Q ?? "")}&p={Band}&n={n ?? GiftCatalogService.PageSize}";
    public static string Img(DeptGiftRow r) => r.HasImage ? $"/images/AwardItem/{r.Id}.jpg?v={r.UpdatedUtc.Ticks}" : "";
    public static string N(int n) => n.ToString("N0");
    public GiftCostPeriodView CostPeriodView => new(Cost!.Period, $"/{Slug}/admin/gifts", new Dictionary<string, string?> { ["t"] = "cost" });
    public string CostLabel => "받은 선물 금액 합계";
    public string Local(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), TimeZoneInfo.FindSystemTimeZoneById(tenant.Current.TimeZoneId)).ToString("M.d");
    public string CostUrl(string? per = null, int? n = null) => $"/{Slug}/admin/gifts/cost?per={per ?? Cost?.Period.Key}&from={From}&to={To}" + (n is int k ? $"&n={k}" : "");
}
