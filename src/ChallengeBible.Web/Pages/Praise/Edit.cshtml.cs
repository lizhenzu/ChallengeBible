using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Praise;

/// <summary>`/{slug}/praise/edit/{id?}` 찬양곡 넣기 · 고치기(ADR 0178): 부서 관리자만.</summary>
[TenantRoles(Roles.TenantAdmin)]
public class EditModel(PraiseService praise, TenantContext tenant) : PageModel, ITitled
{
    public string Title => _editing ? "찬양곡 고치기" : "찬양곡 추가";
    private bool _editing;
    public TenantContext Tenant => tenant;
    public string Kind { get; private set; } = PraiseKind.Praise;
    public string? TitleText { get; private set; }
    public string? Singer { get; private set; }
    public string? Youtube { get; private set; }
    public string? Error { get; private set; }

    public async Task<IActionResult> OnGetAsync(int? id, string? k, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (PraiseKind.All.Any(x => x.Key == k)) Kind = k!;
        if (id is int i)
        {
            if (await praise.GetAsync(i, ct) is not { } s) return NotFound();
            _editing = true;
            (Kind, TitleText, Singer, Youtube) = (s.Kind, s.Title, s.Singer, "https://youtu.be/" + s.VideoId);
        }
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(int? id, string? kind, string? title, string? singer, string? youtube, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (await praise.SaveAsync(id, kind, title, singer, youtube, User.UserName() ?? "", ct) is { } error)
        {
            (_editing, Error, TitleText, Singer, Youtube) = (id is not null, error, title, singer, youtube);
            if (PraiseKind.All.Any(x => x.Key == kind)) Kind = kind!;
            return Page();
        }
        TempData["Msg"] = id is null ? "곡을 넣었어요." : "곡을 고쳤어요.";
        return Redirect($"/{tenant.Current.Slug}/praise?k={kind}");
    }
}
