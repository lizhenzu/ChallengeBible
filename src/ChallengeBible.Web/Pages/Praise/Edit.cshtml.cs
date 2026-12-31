using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Praise;

/// <summary>`/{slug}/praise/edit/{id?}` 찬양곡 넣기 · 고치기(ADR 0178): 부서 관리자와 플랫폼 관리자만. 찬송가를 고칠 때는 `?k=hymn`(ADR 0183).</summary>
public class EditModel(PraiseService praise, TenantContext tenant) : PageModel, ITitled, IPlatformAdminTenantPage
{
    public string Title => _editing ? "찬양곡 고치기" : "찬양곡 추가";
    private bool _editing;
    public TenantContext Tenant => tenant;
    public string Kind { get; private set; } = PraiseKind.Praise;
    /// <summary>찬송가 목록의 곡을 고치는 중(종류를 바꿀 수 없다).</summary>
    public bool FromHymn { get; private set; }
    /// <summary>「찬양 목록」 · 취소가 돌아갈 곳: 종류를 고르고 들어왔으면 그 종류, 아니면 전체(ADR 0184).</summary>
    public string BackHref => $"/{tenant.Current.Slug}/praise" + (PraiseKind.All.Any(x => x.Key == Request.Query["k"]) ? "?k=" + Request.Query["k"] : "");
    public string? No { get; private set; }
    public string? TitleText { get; private set; }
    public string? Singer { get; private set; }
    public string? Youtube { get; private set; }
    public string? Error { get; private set; }

    public async Task<IActionResult> OnGetAsync(int? id, string? k, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!IndexModel.CanEdit(User, tenant)) return Forbid();
        if (PraiseKind.All.Any(x => x.Key == k)) Kind = k!;
        if (id is int i)
        {
            if (await praise.GetAsync(i, k == PraiseKind.Hymn, ct) is not { } s) return NotFound();
            (_editing, FromHymn, No) = (true, k == PraiseKind.Hymn, s.No?.ToString());
            (Kind, TitleText, Singer, Youtube) = (s.Kind, s.Title, s.Singer, "https://youtu.be/" + s.VideoId);
        }
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(int? id, [FromQuery] string? k, string? kind, string? no, string? title, string? singer, string? youtube, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!IndexModel.CanEdit(User, tenant)) return Forbid();
        var fromHymn = id is not null && k == PraiseKind.Hymn;
        if (await praise.SaveAsync(id, fromHymn, new SongInput(kind, no, title, singer, youtube), User.UserName()!, ct) is { } error)
        {
            (_editing, FromHymn, Error, No, TitleText, Singer, Youtube) = (id is not null, fromHymn, error, no, title, singer, youtube);
            if (fromHymn) Kind = PraiseKind.Hymn;
            else if (PraiseKind.All.Any(x => x.Key == kind)) Kind = kind!;
            return Page();
        }
        TempData["Msg"] = id is null ? "곡을 넣었어요." : "곡을 고쳤어요.";
        return Redirect($"/{tenant.Current.Slug}/praise?k={kind}");
    }
}
