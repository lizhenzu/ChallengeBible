using ChallengeBible.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>
/// 공지사항 · 게시판 화면 공용(ADR 0179). 종류는 주소에서만 읽고(폼 값으로 바꿀 수 없다) 정확히 notice · board 일 때만 연다.
/// 주소 제약과 DB 비교는 대소문자를 가리지 않아 "Notice" 같은 값이 권한 확인을 비켜 갈 수 있다.
/// </summary>
public abstract class BoardPageBase : PageModel
{
    [FromRoute(Name = "kind")] public string Kind { get; set; } = "";

    /// <summary>누구나 볼 수 있지만 검색 사이트에는 싣지 않는다(아이 이름 · 사진, ADR 0180).</summary>
    protected void NoIndex() => Response.Headers["X-Robots-Tag"] = "noindex, nofollow";

    public override void OnPageHandlerExecuting(PageHandlerExecutingContext context)
    {
        if (Kind is not (BoardKind.Notice or BoardKind.Board)) context.Result = NotFound();
    }
}
