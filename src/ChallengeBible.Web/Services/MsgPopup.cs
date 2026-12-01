using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 새 쪽지 팝업을 언제 보이나(확정 시안 쪽지-팝업, 2026-11-17 사용자 "로그인 다시 안 해도 F5 누르면 보낸 쪽지를 팝업으로"):
/// 로그인 직후 한 번(안 읽은 쪽지가 있으면) + 그 뒤로는 홈을 새로 열 때 아직 팝업으로 보여 주지 않은 새 쪽지가 오면 한 번.
/// 마지막으로 보여 준 쪽지 번호를 이 브라우저 쿠키에 계정별로 남긴다 — 같은 쪽지로 F5 마다 뜨지 않게.
/// </summary>
public static class MsgPopup
{
    public const string Cookie = "cb-msgpop";
    /// <summary>[3일 후 · 1주일 후](확정 시안 쪽지-팝업-나중에 3): "계정:yyyy-MM-dd:쪽지번호" — 그 날까지, 누른 순간 있던 쪽지(번호 이하)에 대해서만 팝업 · 띠를 띄우지 않는다.
    /// 그 뒤에 온 새 쪽지(번호가 더 큰 것)는 기한과 상관없이 알린다(R-379, 2026-12-01 사용자). 번호가 없는 옛 쿠키는 기한까지 모두 끈다. 팝업 스크립트가 남긴다.</summary>
    public const string SnoozeCookie = "cb-msgsnooze";

    public static async Task<(int Count, IReadOnlyList<MsgRow> List)> DecideAsync(HttpContext http, MessageService msgs, string user, bool afterLogin, CancellationToken ct)
    {
        var snooze = Snooze(http, user);   // 기한 안이면 (누른 순간의 가장 새 쪽지 번호)
        var n = await msgs.UnreadAsync(user, ct);
        if (n == 0) return (0, []);
        var unread = (await msgs.InboxAsync(user, ct)).Where(r => r.Unread).ToList();
        if (unread.Count == 0) return (0, []);
        var top = unread.Max(r => r.Id);
        if (snooze is { } z && top <= z) return (0, []);   // 미룬 쪽지뿐이면 조용히. 더 새 쪽지가 있으면 아래로 이어져 알린다
        var seen = Seen(http, user);
        if (!afterLogin && top <= seen) return (0, []);
        http.Response.Cookies.Append(Cookie, $"{Uri.EscapeDataString(user)}:{top}", new CookieOptions
        {
            HttpOnly = true, Secure = http.Request.IsHttps, SameSite = SameSiteMode.Lax, MaxAge = TimeSpan.FromDays(60), IsEssential = true,
        });
        return (n, unread.Take(3).ToList());
    }

    /// <summary>미루기 기한 안이면 그때 가장 새 쪽지 번호(옛 쿠키는 long.MaxValue = 기한까지 모두 끔), 아니면 null.</summary>
    private static long? Snooze(HttpContext http, string user)
    {
        if (http.Request.Cookies[SnoozeCookie] is not { } v) return null;
        var parts = v.Split(':');
        if (parts.Length < 2) return null;
        long top = long.MaxValue;
        var dateAt = parts.Length - 1;
        if (parts.Length >= 3 && long.TryParse(parts[^1], out var t)) { top = t; dateAt = parts.Length - 2; }
        var name = Uri.UnescapeDataString(string.Join(':', parts[..dateAt]));
        if (name != user || !DateOnly.TryParseExact(parts[dateAt], "yyyy-MM-dd", out var until)) return null;
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(http.RequestServices.GetRequiredService<TimeProvider>().GetUtcNow().UtcDateTime, TimeZoneInfo.FindSystemTimeZoneById("Asia/Seoul")));
        return today < until ? top : null;
    }

    private static long Seen(HttpContext http, string user)
    {
        if (http.Request.Cookies[Cookie] is not { } v) return 0;
        var i = v.LastIndexOf(':');
        return i > 0 && Uri.UnescapeDataString(v[..i]) == user && long.TryParse(v[(i + 1)..], out var id) ? id : 0;
    }
}
