using System.Globalization;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;

namespace ChallengeBible.Web.Services;

/// <summary>입력 현황의 한 칸: 모두 채움 · 빠진 곳 있음(말씀 · 퀴즈만) · 초안(말씀은 없음, ADR 0161) · 없음.</summary>
public enum InputState { None, Draft, Some, Full }

/// <summary>한 종류의 개수. 단위는 날(말씀 · 퀴즈 · 기도) 또는 주(암송).</summary>
public sealed record InputCount(int Total, int Full, int Some, int Draft, int None)
{
    public int Left => Total - Full;
    /// <summary>버림 — 하나라도 남으면 100% 가 되지 않는다.</summary>
    public int Percent => Total == 0 ? 0 : Full * 100 / Total;

    public static InputCount Of(IEnumerable<InputState> states)
    {
        var s = states.ToList();
        return new(s.Count, s.Count(x => x == InputState.Full), s.Count(x => x == InputState.Some), s.Count(x => x == InputState.Draft), s.Count(x => x == InputState.None));
    }
}

/// <summary>오늘부터 아직 안 된 날 한 줄. 누르면 첫 번째 안 된 종류의 입력 화면으로 간다.</summary>
public sealed record InputTodo(DateOnly Date, string Text, ContentKind First);

/// <summary>한 해 입력 현황의 판정(R-400). 화면과 DB 를 모르는 순수 함수다. 공용 콘텐츠만 센다.</summary>
public static class InputYear
{
    public static readonly ContentKind[] Kinds = [ContentKind.Word, ContentKind.Quiz, ContentKind.Recite, ContentKind.Prayer];

    public static string Name(ContentKind k) => k switch
    {
        ContentKind.Word => "말씀", ContentKind.Quiz => "퀴즈", ContentKind.Recite => "암송", _ => "기도",
    };

    public static string Label(InputState s) => s switch
    {
        InputState.Full => "모두 채움", InputState.Some => "빠진 곳 있음", InputState.Draft => "초안", _ => "없음",
    };

    public static InputState Of(WordCheckDay w) => w.Missing.Count == 0 ? InputState.Full : InputState.Some;

    public static InputState Of(QuizCheckDay q) => q.Status == ContentStatus.Draft ? InputState.Draft : q.Missing.Count == 0 ? InputState.Full : InputState.Some;

    public static InputState Of(ContentSlot s) => s.Status switch
    {
        ContentStatus.Published => InputState.Full, ContentStatus.Draft => InputState.Draft, _ => InputState.None,
    };

    /// <summary>그날 암송의 주 번호(0052). 새해 첫 일요일 전은 지난해 마지막 주다.</summary>
    public static byte WeekNo(DateOnly d) => (byte)Week.Of(d, DayOfWeek.Sunday).NumberInYear;

    public static IEnumerable<DateOnly> Days(int year) =>
        Enumerable.Range(0, DateTime.IsLeapYear(year) ? 366 : 365).Select(new DateOnly(year, 1, 1).AddDays);

    /// <summary>날짜로 넣는 종류(말씀 · 퀴즈)를 한 해 날짜마다 한 칸으로.</summary>
    public static Dictionary<DateOnly, InputState> ByDate(int year, IEnumerable<(string Date, InputState State)> rows)
    {
        var have = rows.ToDictionary(r => DateOnly.ParseExact(r.Date, "yyyy-MM-dd", CultureInfo.InvariantCulture), r => r.State);
        return Days(year).ToDictionary(d => d, d => have.GetValueOrDefault(d));
    }

    /// <summary>번호로 반복하는 종류(암송 = 주 번호, 기도 = 날짜 번호)를 한 해 날짜마다 한 칸으로 편다.</summary>
    public static Dictionary<DateOnly, InputState> BySlot(int year, ContentKind kind, IReadOnlyDictionary<byte, InputState> slots) =>
        Days(year).ToDictionary(d => d, d => slots.GetValueOrDefault(kind == ContentKind.Recite ? WeekNo(d) : (byte)d.Day));

    /// <summary>그해 날짜에 나오는 주 번호(보통 52개, 53주인 해가 끼면 53개).</summary>
    public static List<byte> WeeksIn(int year) => Days(year).Select(WeekNo).Distinct().ToList();

    /// <summary>from 부터 그해 끝까지 네 가지 중 하나라도 안 된 날, 앞에서 take 개.</summary>
    public static List<InputTodo> Todo(IReadOnlyDictionary<ContentKind, Dictionary<DateOnly, InputState>> days, DateOnly from, int take) =>
        days[ContentKind.Word].Keys.Where(d => d >= from).Order()
            .Select(d => (Date: d, Left: Kinds.Where(k => days[k][d] != InputState.Full).Select(k => (Kind: k, State: days[k][d])).ToList()))
            .Where(x => x.Left.Count > 0).Take(take)
            .Select(x => new InputTodo(x.Date, string.Join(", ", x.Left.GroupBy(l => l.State).Select(g => $"{string.Join(" · ", g.Select(l => Name(l.Kind)))} {Label(g.Key)}")), x.Left[0].Kind))
            .ToList();
}
