namespace ChallengeBible.Web.Pages;

/// <summary>
/// 「성경 단어 검색창 + 4가지 도전」 공용 덩어리(_ChallengeBlock.cshtml)에 넘기는 값. 첫 화면(/)과 부서 홈이 같이 쓴다
/// (2026-12-15 사용자: 검색창 아래는 어떤 상태든 똑같이 보이게, 검색창은 언제나 보이게).
/// 프로그램 주소가 null 이면 그 도전은 그리지 않는다(365축복기도를 볼 수 없는 역할 등. 부서별 끄기는 없다, ADR 0158).
/// </summary>
/// <param name="SearchAction">검색을 보낼 주소.</param>
/// <param name="SearchOn">검색을 쓸 수 있는지(로그인한 부서 화면이면 늘 켬). 꺼져 있으면 누르면 안내만 한다.</param>
/// <param name="Guest">로그인 전인지. 그러면 검색은 로그인 창으로 보낸다.</param>
/// <param name="GuestReturn">로그인 전 검색 뒤에 돌아올 주소(없으면 그냥 로그인 창).</param>
public sealed record ChallengeBlock(string SearchAction, bool SearchOn, bool Guest, string? GuestReturn,
    string? Mission, string? Reading, string? Copy, string? Prayer)
{
    /// <summary>01 자리의 점수 동그라미(ADR 0193) — 참여자만. 누르면 「나의 도전」.</summary>
    public ChallengeBible.Web.Services.PointRing? Score { get; init; }
    /// <summary>02 ~ 04 자리의 진도율(ADR 0193) — 로그인 · 승인된 소속만. 없으면 번호를 보인다.</summary>
    public IReadOnlyList<ChallengeBible.Web.Services.ChallengeRow>? Rows { get; init; }
}
