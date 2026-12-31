using System.Linq.Expressions;
using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query.SqlExpressions;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 일반 요청용 DbContext. 영역 범위 표에는 전역 필터(TenantId = 이 요청의 영역)를,
/// 공용 콘텐츠 표에는 (공용 또는 이 요청의 영역)을 건다.
/// DB 의 RLS 와 같은 조건을 앱에서 한 번 더 거는 것이다(0020 이중 격리).
/// 영역을 넘는 일은 <see cref="SystemDbContextFactory"/> 로만 한다(물리 설계 3-3).
/// </summary>
public class AppDbContext(DbContextOptions<AppDbContext> options, int? tenantId) : DbContext(options)
{
    /// <summary>필터 기준 영역. 시스템 연결에서는 null 이고 필터를 끈다.</summary>
    public int? CurrentTenantId { get; } = tenantId;
    public bool FilterTenants { get; init; } = true;
    /// <summary>사람 범위 표(통독 · 책갈피)의 필터 기준 아이디. 로그인 전이면 null 이라 아무 행도 보이지 않는다.</summary>
    public string? CurrentUserName { get; init; }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<AppRole> IdentityRoleRows => Set<AppRole>();
    public DbSet<AppUserRole> UserRoles => Set<AppUserRole>();
    public DbSet<UserSetting> UserSettings => Set<UserSetting>();
    public DbSet<UserLastLogin> UserLastLogins => Set<UserLastLogin>();   // 마지막 접속(ADR 0176)
    public DbSet<VisitCount> VisitCounts => Set<VisitCount>();   // 방문 수(ADR 0182)
    public DbSet<SignupApplication> SignupApplications => Set<SignupApplication>();
    public DbSet<DeptRoleUserAssoc> DeptRoles => Set<DeptRoleUserAssoc>();
    public DbSet<CodeData> CodeData => Set<CodeData>();
    public DbSet<Person> People => Set<Person>();
    public DbSet<ClassTerm> ClassTerms => Set<ClassTerm>();
    public DbSet<WorshipSchedule> WorshipSchedules => Set<WorshipSchedule>();   // 예배 안내(ADR 0116)
    public DbSet<TenantIntro> TenantIntros => Set<TenantIntro>();   // 부서 소개 화면(ADR 0140)
    public DbSet<WeeklyWord> WeeklyWords => Set<WeeklyWord>();   // 부서가 직접 입력하는 이번 주 말씀(ADR 0142)
    public DbSet<TenantIntroSeen> TenantIntroSeens => Set<TenantIntroSeen>();
    public DbSet<Bulletin> Bulletins => Set<Bulletin>();   // 부서 주보(ADR 0117)
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();   // 탈퇴 신청(ADR 0119)
    public DbSet<BulletinFile> BulletinFiles => Set<BulletinFile>();
    public DbSet<AlbumVideo> AlbumVideos => Set<AlbumVideo>();   // 부서 동영상(ADR 0185)
    public DbSet<Album> Albums => Set<Album>();   // 부서 사진첩(ADR 0118)
    public DbSet<Photo> Photos => Set<Photo>();
    public DbSet<SchoolClass> Classes => Set<SchoolClass>();
    public DbSet<ClassMember> ClassMembers => Set<ClassMember>();
    public DbSet<AttendanceCheck> AttendanceChecks => Set<AttendanceCheck>();
    public DbSet<TenantSeason> TenantSeasons => Set<TenantSeason>();

    public DbSet<BibleBook> BibleBooks => Set<BibleBook>();
    public DbSet<BibleTranslation> BibleTranslations => Set<BibleTranslation>();
    public DbSet<BibleVerse> BibleVerses => Set<BibleVerse>();
    public DbSet<BibleBookOverview> BibleBookOverviews => Set<BibleBookOverview>();
    public DbSet<ChapterMedia> ChapterMedia => Set<ChapterMedia>();
    public DbSet<DailyWordClip> DailyWordClips => Set<DailyWordClip>();
    public DbSet<VerseTime> VerseTimes => Set<VerseTime>();   // 절별 시간표(ADR 0191)
    public DbSet<DailyWord> DailyWords => Set<DailyWord>();
    public DbSet<DailyPrayer> DailyPrayers => Set<DailyPrayer>();
    public DbSet<DailyQuiz> DailyQuizzes => Set<DailyQuiz>();
    public DbSet<DailyQuizChoice> DailyQuizChoices => Set<DailyQuizChoice>();
    public DbSet<DailyQuizAcceptedAnswer> DailyQuizAcceptedAnswers => Set<DailyQuizAcceptedAnswer>();
    public DbSet<WeeklyVerse> WeeklyVerses => Set<WeeklyVerse>();

    public DbSet<GuardianLink> GuardianLinks => Set<GuardianLink>();
    public DbSet<MissionActivity> MissionActivities => Set<MissionActivity>();
    public DbSet<QuizAttempt> QuizAttempts => Set<QuizAttempt>();

    public DbSet<ReadingBookmark> ReadingBookmarks => Set<ReadingBookmark>();

    public DbSet<BibleChapter> BibleChapters => Set<BibleChapter>();
    public DbSet<ReadingRound> ReadingRounds => Set<ReadingRound>();
    public DbSet<ReadingVerse> ReadingVerses => Set<ReadingVerse>();
    public DbSet<CopyVerse> CopyVerses => Set<CopyVerse>();
    public DbSet<MemberTag> MemberTags => Set<MemberTag>();
    public DbSet<TodoRule> TodoRules => Set<TodoRule>();
    public DbSet<Duty> Duties => Set<Duty>();
    public DbSet<PraiseSong> PraiseSongs => Set<PraiseSong>();   // 부서 찬양곡(ADR 0178)
    public DbSet<Hymn> Hymns => Set<Hymn>();   // 찬송가(ADR 0183) — 공용
    public DbSet<BoardPost> BoardPosts => Set<BoardPost>();   // 공지사항 · 게시판(ADR 0179)
    public DbSet<BoardFile> BoardFiles => Set<BoardFile>();
    public DbSet<BoardComment> BoardComments => Set<BoardComment>();
    public DbSet<BoardPostView> BoardViews => Set<BoardPostView>();
    public DbSet<Sermon> Sermons => Set<Sermon>();   // 오늘의 5분설교(ADR 0175) — 공용
    public DbSet<CommonPrayer> CommonPrayers => Set<CommonPrayer>();   // 함께 드리는 기도(ADR 0177) — 공용
    public DbSet<Prayer365> Prayers365 => Set<Prayer365>();   // 자녀를 위한 365축복기도(ADR 0106) — 공용
    public DbSet<Prayer365Log> Prayer365Logs => Set<Prayer365Log>();
    public DbSet<Prayer365View> Prayer365Views => Set<Prayer365View>();
    public DbSet<Message> Messages => Set<Message>();   // 쪽지(ADR 0112) — 계정 단위
    public DbSet<MessageTarget> MessageTargets => Set<MessageTarget>();
    public DbSet<MessageReceipt> MessageReceipts => Set<MessageReceipt>();
    public DbSet<ReadingChapterRead> ReadingChapterReads => Set<ReadingChapterRead>();
    public DbSet<ReadingChapterProgress> ReadingChapterProgresses => Set<ReadingChapterProgress>();
    public DbSet<SearchLog> SearchLogs => Set<SearchLog>();

    public DbSet<FamilyTeam> FamilyTeams => Set<FamilyTeam>();
    public DbSet<FamilyMember> FamilyMembers => Set<FamilyMember>();
    public DbSet<FamilyRequest> FamilyRequests => Set<FamilyRequest>();
    public DbSet<FamilyNotice> FamilyNotices => Set<FamilyNotice>();
    public DbSet<FamilyMilestoneConfig> FamilyMilestoneConfigs => Set<FamilyMilestoneConfig>();
    public DbSet<FamilyMilestoneHidden> FamilyMilestonesHidden => Set<FamilyMilestoneHidden>();
    public DbSet<TeamAward> TeamAwards => Set<TeamAward>();

    public DbSet<PromotionRequest> PromotionRequests => Set<PromotionRequest>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<PlatformRuleSetVersion> PlatformRuleSetVersions => Set<PlatformRuleSetVersion>();
    // 선물(ADR 0094)
    public DbSet<GiftItem> GiftItems => Set<GiftItem>();
    public DbSet<GiftItemHidden> GiftItemsHidden => Set<GiftItemHidden>();
    public DbSet<GiftSetting> GiftSettings => Set<GiftSetting>();
    public DbSet<GiftCreditRate> GiftCreditRates => Set<GiftCreditRate>();
    public DbSet<GiftReadingAmount> GiftReadingAmounts => Set<GiftReadingAmount>();
    public DbSet<Gift> Gifts => Set<Gift>();
    public DbSet<GiftLog> GiftLogs => Set<GiftLog>();
    public DbSet<GiftPointUse> GiftPointUses => Set<GiftPointUse>();
    public DbSet<TeamAwardArchive> TeamAwardArchives => Set<TeamAwardArchive>();
    public DbSet<GiftYearClose> GiftYearCloses => Set<GiftYearClose>();
    public DbSet<QuizAiPrompt> QuizAiPrompts => Set<QuizAiPrompt>();
    public DbSet<QuizAiSetting> QuizAiSettings => Set<QuizAiSetting>();   // AI 퀴즈 출제 설정(ADR 0164)
    public DbSet<QuizAiDraft> QuizAiDrafts => Set<QuizAiDraft>();   // AI 가 만든 문제 묶음(ADR 0164)
    public DbSet<VoiceSetting> VoiceSettings => Set<VoiceSetting>();   // 음성 만들기 설정(Typecast)
    public DbSet<VoiceCatalog> VoiceCatalog => Set<VoiceCatalog>();   // 타입캐스트 목소리 목록(dbo.Voice, 읽기 전용)
    public DbSet<TestScenario> TestScenarios => Set<TestScenario>();   // 시험 시나리오(테스트 로그인 페이지)

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.HasDefaultSchema("app");
        b.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        foreach (var type in b.Model.GetEntityTypes().Select(t => t.ClrType).ToList())
        {
            var name = typeof(ITenantOwned).IsAssignableFrom(type) ? nameof(TenantFilter)
                     : typeof(ISharedContent).IsAssignableFrom(type) ? nameof(SharedFilter)
                     : typeof(IPersonOwned).IsAssignableFrom(type) ? nameof(PersonFilter)
                     : null;
            if (name is null) continue;
            var method = typeof(AppDbContext).GetMethod(name, BindingFlags.NonPublic | BindingFlags.Instance)!.MakeGenericMethod(type);
            b.Entity(type).HasQueryFilter((LambdaExpression)method.Invoke(this, null)!);
        }

        // 표시 이름(성 + 이름)을 SQL 로 번역한다. InMemory 에서는 메서드 본문이 그대로 돈다
        b.HasDbFunction(typeof(AppUser).GetMethod(nameof(AppUser.FullName))!)
            .HasTranslation(args => new SqlFunctionExpression("CONCAT", args, nullable: false, argumentsPropagateNullability: [false, false], typeof(string), null));

        // 진급 요청(0030): 이 영역이 보낸 쪽이거나 받는 쪽인 행만 — RLS sec.fn_Promotion 과 같은 조건
        b.Entity<PromotionRequest>().HasQueryFilter(p => !FilterTenants || p.SourceTenantId == CurrentTenantId || p.TargetTenantId == CurrentTenantId);
    }

    // 가장 중(0067)에 남기는 감사 로그에는 가장한 플랫폼 관리자를 함께 적는다
    private void StampImpersonator()
    {
        if (AuditContext.Impersonator is not { } imp) return;
        foreach (var e in ChangeTracker.Entries<AuditLog>().Where(e => e.State == EntityState.Added && e.Entity.ImpersonatorUserName is null))
            e.Entity.ImpersonatorUserName = imp;
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampImpersonator();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        StampImpersonator();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private Expression<Func<T, bool>> TenantFilter<T>() where T : ITenantOwned =>
        e => !FilterTenants || e.TenantId == CurrentTenantId;

    private Expression<Func<T, bool>> SharedFilter<T>() where T : ISharedContent =>
        e => !FilterTenants || e.TenantId == null || e.TenantId == CurrentTenantId;

    // 사람 범위: 부서와 무관하게 이 요청의 사람 것만. 시스템 연결(FilterTenants = false)은 관리자 초기화용
    private Expression<Func<T, bool>> PersonFilter<T>() where T : IPersonOwned =>
        e => !FilterTenants || e.UserName == CurrentUserName;
}
