using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Api;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// 접속 문자열은 Git 에 두지 않는다(X-21): 개발은 user-secrets, 운영은 호스팅 환경 설정.
var connectionString = builder.Configuration.GetConnectionString("App") ?? "";

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<TenantClock>();
builder.Services.AddScoped<RequestScope>();
builder.Services.AddScoped<IAppDb>(sp => new RequestDbContextFactory(connectionString, sp.GetRequiredService<RequestScope>()));
builder.Services.AddSingleton<ISystemDb>(new SystemDbContextFactory(connectionString));
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<JoinService>();
builder.Services.AddScoped<RosterLinkService>();
builder.Services.AddScoped<OnboardService>();   // 가입 온보딩 S3 ~ S6(ADR 0149)
builder.Services.AddScoped<LeaveService>();
builder.Services.AddScoped<BirthdayListService>();
builder.Services.AddScoped<PeopleSearchService>();
builder.Services.AddScoped<RosterBookService>();   // 교적부(R-361)   // 인명 검색(R-358)
builder.Services.AddScoped<StaffService>();   // 임원 및 기타(2026-11-21)
builder.Services.AddScoped<TenantContext>();
builder.Services.AddScoped<TenantPageFilter>();
builder.Services.AddScoped<MemberAdminService>();
builder.Services.AddScoped<PeopleService>();
builder.Services.AddScoped<ClassService>();
builder.Services.AddScoped<AttendanceService>();
builder.Services.AddScoped<ClassMoveService>();
builder.Services.AddScoped<PlatformTenantService>();
builder.Services.AddScoped<MissionService>();
builder.Services.AddScoped<ContentAdminService>();
builder.Services.AddScoped<BibleImportService>();
builder.Services.AddScoped<BibleTextService>();
builder.Services.AddScoped<AdminHomeService>();
builder.Services.AddScoped<BibleMarkService>();
builder.Services.AddScoped<ReadCardService>();
builder.Services.AddScoped<ReadingService>();
builder.Services.AddScoped<BibleSearchService>();
builder.Services.AddScoped<ReadingBoardService>();
builder.Services.AddScoped<BoardProfileService>();
builder.Services.AddScoped<BrandingService>();
builder.Services.AddScoped<WorshipService>();   // 예배 안내(ADR 0116)
builder.Services.AddScoped<WeeklyWordService>();   // 부서가 직접 입력하는 이번 주 말씀(ADR 0143)
builder.Services.AddScoped<IntroService>();   // 부서 소개 화면(ADR 0140)
builder.Services.AddScoped<BulletinService>();   // 부서 주보(ADR 0117)
builder.Services.AddScoped<BoardService>();   // 공지사항 · 게시판(ADR 0179)
builder.Services.AddSingleton<BoardLimiter>();
builder.Services.AddScoped<PraiseService>();   // 부서 찬양(ADR 0178)
builder.Services.AddScoped<AlbumVideoService>();   // 부서 동영상(ADR 0185)
builder.Services.AddScoped<AlbumService>();   // 부서 사진첩(ADR 0118)
builder.Services.AddScoped<SeasonService>();
builder.Services.AddScoped<MilestoneService>();
builder.Services.AddScoped<PhotoService>();
builder.Services.AddScoped<ContentCalendarService>();
builder.Services.AddScoped<PlatformHomeService>();
builder.Services.AddScoped<PlatformTodayService>();   // 오늘 현황(플랫폼 홈 숫자 → 목록)
builder.Services.AddScoped<LastLoginService>();   // 마지막 접속(ADR 0176)
builder.Services.AddScoped<VisitService>();   // 방문 통계(ADR 0182)
builder.Services.AddScoped<PlatformAccountService>();
builder.Services.AddScoped<MissionDayDeleteService>();
builder.Services.AddScoped<RuleService>();
builder.Services.AddScoped<PlatformRuleService>();
builder.Services.AddScoped<MemberDetailService>();
builder.Services.AddScoped<TenantContentService>();
builder.Services.AddScoped<RankingService>();
builder.Services.AddScoped<RosterService>();
builder.Services.AddScoped<HomeService>();
builder.Services.AddScoped<ChallengeCardService>();   // 나의 도전 현황 통합 카드(2026-11-23 사용자)
builder.Services.AddScoped<LandingService>();
builder.Services.AddScoped<LobbyService>();
builder.Services.AddScoped<BookOverviewService>();
builder.Services.AddScoped<ChapterMediaService>();
builder.Services.AddScoped<FamilyTeamService>();
builder.Services.AddScoped<FamilyStageService>();
builder.Services.AddScoped<FamilyAwardService>();
builder.Services.AddScoped<FamilyJoinService>();
builder.Services.AddScoped<ImpersonationService>();
builder.Services.AddScoped<UserSwitchService>();   // 사람 바꾸기(ADR 0096)
builder.Services.AddScoped<MyAccountService>();
builder.Services.AddSingleton<ErrorLog>();
builder.Services.AddSingleton<AppInfo>();
builder.Services.AddScoped<OpsService>();
builder.Services.AddScoped<GiftCatalogService>();
builder.Services.AddScoped<DeptGiftService>();   // 부서 선물 설정(ADR 0094)   // 선물 상품 관리(ADR 0094 A)
builder.Services.AddScoped<PersonalGiftService>();   // 개인 선물 고르기(ADR 0094 B)
builder.Services.AddScoped<CheerService>();
builder.Services.AddScoped<CrossFamilyService>();   // 부서를 넘는 가족팀(ADR 0154) — 시스템 연결은 여기만   // 응원하기(2026-11-27 팀보기 → ADR 0154 4가지 도전 공통)
builder.Services.AddHostedService<MessagePurgeService>();   // 30일 지난 쪽지 자동 삭제(R-387)
builder.Services.AddScoped<GiftBoxService>();   // 선물함(2026-11-27 민트 시안)
builder.Services.AddScoped<TeamGiftService>();   // 가족팀 · 친구팀 선물(ADR 0094 F)
builder.Services.AddScoped<GiftOrderService>();   // 선물 구매 · 전달 처리 · 부서 카드(ADR 0094 G)
builder.Services.AddScoped<VoiceService>();   // 음성 만들기(Typecast, 플랫폼 관리자)
builder.Services.AddHttpClient("typecast", c => c.Timeout = TimeSpan.FromSeconds(60));
builder.Services.AddScoped<QuizAiPromptService>();   // 퀴즈 출제 AI 프롬프트(유년부 그대로)
builder.Services.AddSingleton<QuizAiQueue>();   // AI 퀴즈 출제(ADR 0164): 줄 · 일꾼 · 클로드 호출
builder.Services.AddScoped<QuizAiService>();
builder.Services.AddScoped<IQuizAiClient, ClaudeQuizAiClient>();
builder.Services.AddHttpClient(ClaudeQuizAiClient.HttpName, c => c.Timeout = Timeout.InfiniteTimeSpan);   // 시간 제한은 QuizAiService.CallLimit
builder.Services.AddHostedService<QuizAiWorker>();
builder.Services.AddScoped<VerseTimeService>();   // 절별 시간표(ADR 0191)
builder.Services.AddScoped<WordToolsService>();   // 말씀 입력 · 퀴즈 출제 도구(유년부에서 옮김)
builder.Services.AddScoped<ResetService>();   // 완전 초기화(ADR 0102)
builder.Services.AddScoped<YuyunbuImportService>();   // 유년부 계정 이관 API(ADR 0156)
builder.Services.AddScoped<YuyunbuReadingImportService>();   // 유년부 통독 실적 반영 API(ADR 0169)
builder.Services.AddScoped<MemberExportService>();   // 회원 내보내기(복원용 SQL, 2026-11-21)
builder.Services.AddScoped<CommonPrayerService>();   // 함께 드리는 기도(ADR 0177)
builder.Services.AddScoped<Prayer365Service>();   // 자녀를 위한 365축복기도(ADR 0106)
builder.Services.AddScoped<SermonService>();   // 오늘의 5분설교(ADR 0175)
builder.Services.AddScoped<SqlConsoleService>();   // 플랫폼 SQL 실행(ADR 0107)
builder.Services.AddScoped<MessageService>();   // 쪽지(ADR 0112)
builder.Services.AddScoped<GiftCostService>();   // 선물 총비용 · 엑셀(ADR 0094 G-2 · 정한 것 13)
builder.Services.AddScoped<RosterUploadService>();   // 명단 올리기(ADR 0097)
builder.Services.AddScoped<CopyService>();   // 도전!!!성경필사(ADR 0099)
builder.Services.AddScoped<CopyGiftService>();   // 필사 완필 선물(ADR 0099, R-307)
builder.Services.AddScoped<TodoService>();   // 오늘 할 일(ADR 0100)
builder.Services.AddScoped<TodoRuleService>();
builder.Services.AddScoped<PlatformTodoService>();
builder.Services.AddScoped<BirthdayGiftService>();   // 생일 선물 · 로그인 없는 링크(ADR 0094 D · 정한 것 14)
builder.Services.AddScoped<NewcomerGiftService>();   // 새친구 · 전도 선물(ADR 0094 C · 정한 것 15)
builder.Services.AddScoped<ReadingGiftService>();   // 완독 선물(ADR 0094 E · 정한 것 16)
// 로그인 없는 선물 링크(R-287): 같은 접속 주소가 1분에 많이 열면 잠시 막는다(열쇠를 마구 넣어 보는 것 막기)
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy(ChallengeBible.Web.Pages.GiftLinkModel.Limit, ctx => System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "none",
        _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
builder.Services.AddScoped<TestToolsService>();   // 임시 시험 도구(ADR 0095), 개발 환경에서만(R-405)
builder.Services.AddScoped<DeptAdminRuleService>();   // 부서 관리자 규칙(역할 · 업무 → 부서 관리자)
// 해설 표(dbo.eBibleSummary)는 읽기만 한다(ADR 0056): 읽기 전용 계정(BibleNote)이 있으면 그것으로 접속한다.
var bibleNoteConnection = builder.Configuration.GetConnectionString("BibleNote") ?? connectionString;
builder.Services.AddSingleton(sp => new BibleNoteService(bibleNoteConnection, sp.GetRequiredService<ILogger<BibleNoteService>>()));
builder.Services.AddScoped<GuardianService>();
builder.Services.AddScoped<PromotionService>();
builder.Services.AddScoped<PromotionApprover>();
builder.Services.AddScoped<TenantResolver>();
builder.Services.AddAntiforgery(o => o.HeaderName = "RequestVerificationToken");
builder.Services.AddMemoryCache();
builder.Services.AddScoped<ChallengeBible.Web.Auth.UserNameGate>();
builder.Services.AddSingleton<LookupLimiter>();
builder.Services.AddSingleton<GuestFeedbackLimiter>();   // 로그인 전 접수 하루 3번(R-393)
builder.Services.AddSingleton<AdminLoginLimiter>();
builder.Services.AddSingleton<RecoveryLimiter>();   // 비밀번호 찾기 횟수 제한(ADR 0158, R-395)
builder.Services.AddSingleton<IMailSender, SmtpMailSender>();   // 메일 발송(Mail:* 설정, 비밀번호는 서버 설정에서만)
builder.Services.AddScoped<PasswordRecoveryService>();
builder.Services.AddScoped<DeptAdminLoginService>();   // 부서 관리자 로그인(R-364)
builder.Services.AddScoped<DeptStudentLoginService>();   // 부서 대표 학생 로그인(R-367)

// 쿠키를 푸는 키를 DB 에 둔다(ADR 0055): 게시 · 앱 재시작 뒤에도 로그인이 유지된다.
// 개발(테스트 포함)은 기본값(사용자 프로필 폴더)을 쓴다.
var dataProtection = builder.Services.AddDataProtection().SetApplicationName("ChallengeBible");
if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddDbContext<KeyStoreDbContext>(o => o.UseSqlServer(connectionString));
    dataProtection.PersistKeysToDbContext<KeyStoreDbContext>();
}

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "cb.auth";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Lax;
        o.LoginPath = "/account/login";
        o.LogoutPath = "/account/logout";
        o.AccessDeniedPath = "/account/denied";
        o.ExpireTimeSpan = TimeSpan.FromDays(30);
        o.SlidingExpiration = true;
    });
builder.Services.AddAuthorization(o =>
    o.AddPolicy(CurrentUser.PlatformAdminPolicy, p => p.RequireClaim(CurrentUser.PlatformAdminClaim, "1")));
// 한글을 &#x...; 로 바꾸지 않고 그대로 쓴다(화면 크기 · 검색).  < > & " 등은 그대로 이스케이프된다.
builder.Services.Configure<Microsoft.Extensions.WebEncoders.WebEncoderOptions>(o =>
    o.TextEncoderSettings = new System.Text.Encodings.Web.TextEncoderSettings(System.Text.Unicode.UnicodeRanges.All));
builder.Services.AddRazorPages(o =>
{
    o.Conventions.ConfigureFilter(new ServiceFilterAttribute(typeof(TenantPageFilter)));
    o.Conventions.AuthorizeFolder("/");
    o.Conventions.AllowAnonymousToPage("/Index");
    o.Conventions.AllowAnonymousToPage("/Account/Login");
    o.Conventions.AllowAnonymousToPage("/Account/AdminLogin");
    o.Conventions.AllowAnonymousToPage("/Account/TestLogin");   // 테스트 로그인(2026-12-04, 시험 기간 임시) — 운영에서는 404(R-405)
    o.Conventions.AllowAnonymousToPage("/Account/ImportedLogin");   // 이관 명단 로그인(2026-12-18, 운영에서는 404 — R-405)
    o.Conventions.AllowAnonymousToPage("/TestTools/Login");   // 옛 상황별 로그인 주소 → 테스트 로그인으로
    o.Conventions.AllowAnonymousToPage("/Account/DeptLogin");   // 부서 관리자 로그인(R-364)
    o.Conventions.AllowAnonymousToPage("/Account/StudentLogin");   // 부서 대표 학생 로그인(R-367)
    o.Conventions.AllowAnonymousToPage("/Account/Signup");
    foreach (var rp in new[] { "Recover", "RecoverVerify", "RecoverSent", "RecoverHelp", "ResetPassword" })
        o.Conventions.AllowAnonymousToPage("/Account/" + rp);   // 비밀번호 찾기(ADR 0158, R-395): 로그인 전
    o.Conventions.AllowAnonymousToPage("/Error");
    o.Conventions.AllowAnonymousToPage("/Install");
    o.Conventions.AllowAnonymousToPage("/SermonView/Index");
    o.Conventions.AllowAnonymousToPage("/SermonView/Plain");   // 오늘의 5분설교(ADR 0175): 누구나
    o.Conventions.AllowAnonymousToPage("/GuestFeedback");   // 로그인 전 개선 · 불편 접수(R-393)
    o.Conventions.AllowAnonymousToPage("/Bulletin/Index");   // 부서 주보 보기(ADR 0117): 누구나
    o.Conventions.AllowAnonymousToPage("/Welcome/Index");   // 부서 소개 화면(ADR 0140): 누구나 — 손님도 들어올 때 먼저 본다
    o.Conventions.AllowAnonymousToPage("/Welcome/Photo");
    o.Conventions.AllowAnonymousToPage("/WeeklyWord/Index");   // 이번 주 말씀 보기(ADR 0143): 누구나
    o.Conventions.AllowAnonymousToPage("/About/Index");   // 부서 소개 보기(ADR 0143): 누구나
    o.Conventions.AllowAnonymousToPage("/Bulletin/File");
    o.Conventions.AllowAnonymousToPage("/Praise/Index");   // 부서 찬양(ADR 0178): 누구나
    foreach (var bp in new[] { "Index", "View", "File", "Share" }) o.Conventions.AllowAnonymousToPage("/Board/" + bp);   // 공지사항 · 자유게시판 보기(ADR 0180): 누구나
    o.Conventions.AllowAnonymousToPage("/Board/ShareImage");
    o.Conventions.AllowAnonymousToPage("/Album/Index");   // 사진첩(ADR 0118): 앨범 공개 범위가 "누구나"면 손님도
    o.Conventions.AllowAnonymousToPage("/Album/Media");   // 앨범·동영상 버튼 화면(ADR 0185). 동영상 목록은 로그인한 우리 부서 사람만
    o.Conventions.AllowAnonymousToPage("/Album/View");
    o.Conventions.AllowAnonymousToPage("/Album/Photo");
    o.Conventions.AllowAnonymousToPage("/TenantHome");   // 부서 홈 둘러보기(R-336): 로그인 안 하면 개인 정보 없는 화면   // 앱 설치 안내(0115): 로그인 전 첫 방문에도
});

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}
app.UseErrorLog();   // 운영 점검의 최근 오류(서버 메모리, 개인 내용 없음) — 오류 화면보다 안쪽에서 남기고 다시 던진다
app.Services.GetRequiredService<AppInfo>();   // 가동 시간은 앱이 켜진 때부터

app.UseHttpsRedirection();
// 얼굴 사진 폴더(wwwroot/profile, 0078)는 주소로 바로 열지 않는다 — 권한을 보는 /{slug}/photo/{계정} 으로만(R-201)
app.Use((ctx, next) =>
{
    if (!ctx.Request.Path.StartsWithSegments("/profile")) return next();
    ctx.Response.StatusCode = StatusCodes.Status404NotFound;
    return Task.CompletedTask;
});
// 선물 이미지 등 나중에 서버에 넣는 그림(wwwroot/images, 설정 `Images:Dir`): MapStaticAssets 는 게시 때 함께 올라간 파일만
// 내보내므로 FTP · 관리 화면으로 넣은 파일(/images/AwardItem/{상품번호}.jpg)은 이것으로 내보낸다(R-274). /images 아래만 연다.
{
    var imagesDir = app.Configuration["Images:Dir"] is { Length: > 0 } d ? d
        : Path.Combine(app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"), "images");
    Directory.CreateDirectory(imagesDir);
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(imagesDir),
        RequestPath = "/images",
    });
}
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseRequestScope();
app.UsePasswordChangeGate();
app.UseVisitCount();   // 방문 수(ADR 0182) — 로그인 확인 뒤, 화면이 정해진 다음에 센다
app.UseAuthorization();

app.MapStaticAssets();
app.MapRazorPages().WithStaticAssets();
app.MapMissionApi();
app.MapBibleApi();
app.MapReadingApi();
app.MapBrandingApi();
app.MapContentApi();
app.MapClaudeLogin();   // 클로드 토큰 로그인(R-424, ADR 0189): 토큰을 설정한 서버에서만

app.Run();

public partial class Program;
