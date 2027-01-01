using Microsoft.AspNetCore.Html;

namespace ChallengeBible.Web.Services;

/// <summary>기호 글자 · 이모지 대신 그려 넣는 작은 SVG(2027-01-02). 크기는 글자 크기를 따른다(site.css .gl). 같은 모양을 mission.js 의 GL 에도 둔다.</summary>
public static class Glyph
{
    private static HtmlString Line(string d, string a11y = "aria-hidden=\"true\"") => new($"<svg class=\"gl\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" {a11y}><path d=\"{d}\"/></svg>");
    private static HtmlString Fill(string d) => new($"<svg class=\"gl\" viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"{d}\"/></svg>");

    public static readonly HtmlString Done = Line("M4 12.5l5 5L20 6.5", "role=\"img\" aria-label=\"완독\"");
    public static readonly HtmlString Close = Line("M6 6l12 12M18 6L6 18");
    public static readonly HtmlString Stop = Fill("M6 6h12v12H6z");
    public static readonly HtmlString Play = Fill("M7 4l13 8-13 8z");
    public static readonly HtmlString Forever = Line("M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 100 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 100-8c-1.9 0-3.5 1.3-5.5 4z");
    public static readonly HtmlString Listen = Line("M4 18v-6a8 8 0 0116 0v6M4 15h3v5H4zM17 15h3v5h-3z");
    public static readonly HtmlString Video = Fill("M3 6h12v12H3zM16 10l5-3v10l-5-3z");
}
