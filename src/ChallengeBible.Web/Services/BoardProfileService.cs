using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 참여자 현황(필사 · 통독 공통, 확정 시안 2026-11-28)의 사람 정보: 구분 칩과 소속 줄.
/// 구분: 학생 · 새친구 → 학생 / 교사 · 임원 → 교사 / 학부모 · 기타 → 학부모.
/// 소속 줄: 학생 「3학년 2반」 · 교사 「3학년 2반 담임 교사」(담임으로 든 반이 있을 때만) · 학부모 「{자녀 이름} 학부모」(보호 관계, 여럿이면 쉼표). 값이 없으면 비운다.
/// </summary>
public sealed class BoardProfileService(ClassService classes)
{
    public async Task<Dictionary<string, (string Kind, string Meta)>> ProfilesAsync(AppDbContext ctx, IReadOnlyList<DeptPerson> members, CancellationToken ct)
    {
        var ids = members.Select(m => m.UserName).ToList();
        var userIds = members.Select(m => m.UserId).ToList();
        var personOf = (await ctx.People.AsNoTracking().Where(p => p.UserId != null && userIds.Contains(p.UserId)).Select(p => new { p.Id, p.UserId }).ToListAsync(ct))
            .GroupBy(p => p.UserId!).ToDictionary(g => g.Key, g => g.First().Id);
        var classOf = await classes.PersonClassNamesAsync(ct);
        var nameOf = members.ToDictionary(m => m.UserName, m => m.Name);
        var kids = (await ctx.GuardianLinks.AsNoTracking().Where(l => ids.Contains(l.GuardianUserName)).Select(l => new { l.GuardianUserName, l.StudentUserName, l.Id }).ToListAsync(ct))
            .OrderBy(l => l.Id).GroupBy(l => l.GuardianUserName)
            .ToDictionary(g => g.Key, g => g.Select(l => nameOf.GetValueOrDefault(l.StudentUserName)).Where(n => !string.IsNullOrEmpty(n)).Distinct().ToList());

        var result = new Dictionary<string, (string, string)>();
        foreach (var m in members)
        {
            var kind = UserRole.KindOf(m.RoleCode);
            var label = DeptMembership.StudentLike(m.RoleCode) ? "학생" : kind is UserRoleKind.Teacher or UserRoleKind.Officer ? "교사" : "학부모";
            var cls = personOf.TryGetValue(m.UserId, out var pid) && classOf.TryGetValue(pid, out var c) ? c : default;
            var meta = label switch
            {
                "학생" => cls.Class ?? "",
                "교사" => cls.Class is null ? "" : cls.Teacher ? cls.Class + " 담임 교사" : "",
                _ => kids.TryGetValue(m.UserName, out var ks) && ks.Count > 0 ? string.Join(", ", ks) + " 학부모" : "",
            };
            result[m.UserName] = (label, meta);
        }
        return result;
    }
}

/// <summary>참여자 현황 한 사람(필사 · 통독 공통). OtDone · NtDone = 구약 · 신약에서 필사 · 통독한 장 수. Round = 이름 아래 회차 표시(통독만, 필사는 null). Completed = 완독 횟수(카드 오른쪽 위 메달, 0 이면 없음).</summary>
public sealed record BoardEntry(string Name, string Kind, string Meta, int OtDone, int NtDone, DateOnly LastOn, int Streak, bool Me, string? UserName = null, string? Round = null, int Completed = 0)
{
    public int Done => OtDone + NtDone;
}

/// <summary>참여자 현황 화면 부품(_ParticipantBoard)에 넘기는 값: 사람들 · 진도율 분모(장 수) · 오늘 · 프로그램별 문구와 주소.</summary>
public sealed record BoardView(IReadOnlyList<BoardEntry> Rows, int OtTotal, int NtTotal, DateOnly Today, BoardTexts Texts, string HomeUrl)
{
    /// <summary>이름 옆 [응원하기](ADR 0154, R-383): 도전(CheerTopics) · 부서 주소 · 오늘 이미 응원한 사람. 비면 버튼이 없다.</summary>
    public CheerLink? Cheer { get; init; }
}

/// <summary>참여자 목록의 응원 버튼 정보. Today = 오늘 이미 응원을 보낸 계정 이름들(「응원함 ✓」).</summary>
public sealed record CheerLink(string Topic, string Slug, IReadOnlySet<string> Today);

/// <summary>프로그램(필사 · 통독)마다 다른 문구.</summary>
public sealed record BoardTexts(string RecentHint, string OnlyHint, string TodayLabel, string StartSub, string RecentSort, string ListLabel, string Foot, string HomeLabel, string Empty);

/// <summary>이어 하는 날 수: 오늘(없으면 어제)부터 거꾸로 날마다 기록이 있는 만큼(필사 메인 · 통독 메인과 같은 셈).</summary>
public static class BoardStreak
{
    public static int Of(IReadOnlySet<DateOnly> days, DateOnly today)
    {
        var n = 0;
        for (var d = days.Contains(today) ? today : today.AddDays(-1); days.Contains(d); d = d.AddDays(-1)) n++;
        return n;
    }
}

/// <summary>참여자 현황 표기(필사 · 통독 공통): 진도율 · 마지막 날짜 · 최근 칩.</summary>
public static class BoardFmt
{
    private const string Days = "일월화수목금토";
    /// <summary>진도율 % (소수 첫째 자리 반올림). 분모 0이면 0.</summary>
    public static double Pct(int done, int total) => total <= 0 ? 0 : Math.Round(done * 100.0 / total, 1, MidpointRounding.AwayFromZero);
    /// <summary>마지막 날짜 「11/28 (토)」.</summary>
    public static string LastDate(DateOnly d) => $"{d.Month}/{d.Day} ({Days[(int)d.DayOfWeek]})";
    public static int Ago(DateOnly last, DateOnly today) => Math.Max(0, today.DayNumber - last.DayNumber);
    /// <summary>최근 칩: 오늘 · 어제 · N일 전(2 ~ 6일) · N일째 쉬는 중(7일 이상). Tone = today · near · rest.</summary>
    public static (string Text, string Tone) Rel(int ago) => ago switch
    {
        0 => ("오늘", "today"),
        1 => ("어제", "near"),
        >= 7 => ($"{ago}일째 쉬는 중", "rest"),
        _ => ($"{ago}일 전", "near"),
    };
    public static string RoleClass(string kind) => kind switch { "학생" => "ks", "교사" => "kt", _ => "kp" };
}
