using ChallengeBible.Web.Pages.Prayer365;
using ChallengeBible.Web.Services;

namespace ChallengeBible.Tests.Web;

public class CommonPrayerTests
{
    [Fact]
    public void R412_기도문은_날마다_차례대로_돌아간다()
    {
        var baseDate = new DateOnly(2026, 8, 27);
        Assert.Equal(0, CommonPrayerService.Index(baseDate, baseDate, 3));
        Assert.Equal(1, CommonPrayerService.Index(baseDate.AddDays(1), baseDate, 3));
        Assert.Equal(0, CommonPrayerService.Index(baseDate.AddDays(3), baseDate, 3));
        Assert.Equal(2, CommonPrayerService.Index(baseDate.AddDays(-1), baseDate, 3));
    }

    [Fact]
    public void R412_이름_자리만_강조하고_글은_인코딩한다()
    {
        var html = ForModel.Marked("**○○(이)**를 <b>").ToString()!;
        Assert.Contains("<em class=\"nm\">○○(이)</em>", html);
        Assert.Contains("&lt;b&gt;", html);
    }

    [Fact]
    public void R412_숨긴_갈래는_주소로도_열리지_않는다()
    {
        Assert.Null(CommonPrayerService.Find("exam"));   // 수험생 기도는 임시로 숨김(2026-12-30)
        Assert.NotNull(CommonPrayerService.Find("healing"));
    }

    [Fact]
    public void R412_부부_기도는_2026년_1월_1일이_첫_편이다()
    {
        foreach (var key in new[] { "wife", "husband" })
            Assert.Equal(new DateOnly(2026, 1, 1), CommonPrayerService.Find(key)!.Base);
    }
}
