namespace ChallengeBible.Web.Pages.Account;

/// <summary>비밀번호 찾기 화면들이 같이 쓰는 것(ADR 0158).</summary>
internal static class RecoverUrl
{
    /// <summary>TempData 로 화면 사이에 넘기는 이메일 · 아이디.</summary>
    public const string LoginKey = "rec-login";

    /// <summary>비밀번호 정하기 링크의 기준 주소. 설정 <c>Mail:BaseUrl</c> 만 믿는다(요청의 Host 를 쓰면 남이 링크를 엉뚱한 주소로 바꿀 수 있다).
    /// 설정이 없으면 개발(시험 포함)에서만 요청 주소를 쓰고, 운영에서는 null(보내지 않음).</summary>
    public static string? Base(HttpContext http, IConfiguration config, IHostEnvironment env) =>
        config["Mail:BaseUrl"] is { Length: > 0 } b ? b.TrimEnd('/')
        : env.IsDevelopment() ? $"{http.Request.Scheme}://{http.Request.Host}" : null;

    public static string Ip(HttpContext http) => http.Connection.RemoteIpAddress?.ToString() ?? "-";
}
