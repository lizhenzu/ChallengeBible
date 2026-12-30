using System.Security.Cryptography;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

public sealed record BoardRow(int Id, string Title, string? Author, bool Pinned, DateTime CreatedUtc, int Views, int Comments, int Files);
public sealed record BoardList(IReadOnlyList<BoardRow> Pinned, IReadOnlyList<BoardRow> Items, int Page, int Pages, int Total);
/// <summary>댓글 한 줄. Body 가 null 이면 「삭제된 댓글」(답글이 남아 있는 것).</summary>
public sealed record BoardCommentRow(int Id, int? ParentId, string? Author, string? AuthorUserName, string? Body, DateTime CreatedUtc);
public sealed record BoardPage(BoardPost Post, string? Author, IReadOnlyList<BoardFile> Files, IReadOnlyList<BoardCommentRow> Comments, int CommentCount);
public sealed record BoardInput(string? Title, string? Body, bool Pinned, bool AllowComments, IReadOnlyList<IFormFile> Files, IReadOnlyCollection<int> Remove, IFormFile? Og, bool OgClear);

/// <summary>
/// 부서 공지사항 · 게시판(ADR 0179, R-414 ~ R-416). 한 기능을 종류(<see cref="BoardKind"/>)로 나눠 쓴다.
/// 읽기는 누구나(ADR 0180), 댓글은 그 부서 승인 회원. 공지는 교사 · 관리자가, 자유게시판은 승인 회원이 쓴다. 표는 RLS + 전역 필터,
/// 파일은 부서 폴더(설정 Boards:Dir, 없으면 App_Data/boards)/{TenantId}/ 에 GUID 이름으로 두고 이 서비스로만 연다.
/// </summary>
public sealed class BoardService(IAppDb db, TenantContext tenant, TimeProvider time, IConfiguration config, IWebHostEnvironment env, BoardLimiter limiter)
{
    public const string LogAction = "Board";
    public const int MaxFiles = 5, PageSize = 20, MaxPinned = 3, NewDays = 3, TitleMax = 100, BodyMax = 10000, CommentMax = 1000;
    public const long MaxBytes = 10 * 1024 * 1024;
    public const string NotFound = "이미 지워진 글이에요.", NotAllowed = "권한이 없어요.";
    public long QuotaBytes => (config.GetValue<long?>("Boards:QuotaMb") ?? 1024) * 1024 * 1024;

    private string Root => config["Boards:Dir"] is { Length: > 0 } d ? d : Path.Combine(env.ContentRootPath, "App_Data", "boards");
    private string Dir => Path.Combine(Root, tenant.Current.Id.ToString(System.Globalization.CultureInfo.InvariantCulture));
    private DateTime Now => time.GetUtcNow().UtcDateTime;

    // ── 권한(R-414) ──
    /// <summary>읽기는 누구나(로그인 안 한 사람 · 다른 부서도, 2026-12-30 사용자 · ADR 0180). 임시 부서에는 없다.</summary>
    public bool CanRead => !tenant.IsLobby;
    /// <summary>글 · 댓글 쓰기는 그 부서 승인 회원만.</summary>
    public bool CanJoin => tenant.IsApproved && !tenant.IsLobby;
    public bool CanWrite(string kind) => CanJoin && (kind == BoardKind.Board || (kind == BoardKind.Notice && tenant.IsStaff));
    /// <summary>고정 · 댓글 막기: 공지는 교사 · 관리자, 게시판은 관리자.</summary>
    public bool CanManage(string kind) => CanJoin && ((kind == BoardKind.Notice && tenant.IsStaff) || (kind == BoardKind.Board && tenant.IsAdmin));
    public bool CanEdit(BoardPost p, string me) => CanJoin && (p.Kind == BoardKind.Notice ? tenant.IsStaff : p.AuthorUserName == me);
    public bool CanDelete(BoardPost p, string me) => CanEdit(p, me) || (CanJoin && tenant.IsAdmin);
    public bool CanDeleteComment(string? author, string me) => CanJoin && (author == me || tenant.IsAdmin);

    /// <summary>검색 로봇 · 카톡 미리보기 수집기인가: 조회수를 세지 않고, 부서홈의 글 제목도 보내지 않는다(ADR 0180).</summary>
    public static bool IsRobot(HttpRequest r) => new[] { "scrap", "bot", "yeti", "crawl", "spider", "slurp", "facebookexternalhit", "daum/", "daumoa" }.Any(x => r.Headers.UserAgent.ToString().Contains(x, StringComparison.OrdinalIgnoreCase));

    // ── 읽기 ──
    public async Task<BoardList> ListAsync(string kind, string? q, int page, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        q = q?.Trim() is { Length: > 0 } s ? s[..Math.Min(s.Length, 50)] : null;
        var all = ctx.BoardPosts.AsNoTracking().Where(p => p.Kind == kind && p.DeletedUtc == null);
        var items = q is null ? all.Where(p => !p.Pinned) : all.Where(p => p.Title.Contains(q) || p.Body.Contains(q));
        var total = await items.CountAsync(ct);
        var pages = Math.Max(1, (total + PageSize - 1) / PageSize);
        page = Math.Clamp(page, 1, pages);
        var pinned = q is null && page == 1 ? await RowsAsync(ctx, all.Where(p => p.Pinned).OrderByDescending(p => p.CreatedUtc).ThenByDescending(p => p.Id), ct) : [];
        var rows = await RowsAsync(ctx, items.OrderByDescending(p => p.CreatedUtc).ThenByDescending(p => p.Id).Skip((page - 1) * PageSize).Take(PageSize), ct);
        return new(pinned, rows, page, pages, total);
    }

    /// <summary>부서홈 칸: 종류마다 마지막 글의 제목 · 조회수(R-414).</summary>
    public async Task<IReadOnlyDictionary<string, (string Title, int Views)>> LatestAsync(CancellationToken ct = default)
    {
        var d = new Dictionary<string, (string, int)>();
        if (!CanRead) return d;
        await using var ctx = db.Create();
        try
        {
            foreach (var kind in new[] { BoardKind.Notice, BoardKind.Board })
                if (await ctx.BoardPosts.AsNoTracking().Where(p => p.Kind == kind && p.DeletedUtc == null).OrderByDescending(p => p.CreatedUtc).ThenByDescending(p => p.Id)
                    .Select(p => new { p.Title, p.ViewCount }).FirstOrDefaultAsync(ct) is { } p) d[kind] = (p.Title, p.ViewCount);
        }
        catch (Microsoft.Data.SqlClient.SqlException e) when (e.Number == 208) { }   // 게시 뒤 APPLY 전: 표가 없어도 부서홈은 열린다
        return d;
    }

    private static async Task<List<BoardRow>> RowsAsync(AppDbContext ctx, IQueryable<BoardPost> q, CancellationToken ct)
    {
        var rows = await q.Select(p => new
        {
            p.Id, p.Title, p.AuthorUserName, p.Pinned, p.CreatedUtc, p.ViewCount,
            Comments = ctx.BoardComments.Count(c => c.PostId == p.Id && c.DeletedUtc == null), Files = ctx.BoardFiles.Count(f => f.PostId == p.Id),
        }).ToListAsync(ct);
        var names = await NamesAsync(ctx, rows.Select(r => r.AuthorUserName), ct);
        return rows.Select(r => new BoardRow(r.Id, r.Title, Name(names, r.AuthorUserName), r.Pinned, r.CreatedUtc, r.ViewCount, r.Comments, r.Files)).ToList();
    }

    private static async Task<Dictionary<string, string>> NamesAsync(AppDbContext ctx, IEnumerable<string?> users, CancellationToken ct)
    {
        var ids = users.OfType<string>().Distinct().ToList();
        return ids.Count == 0 ? [] : (await ctx.Users.AsNoTracking().Where(u => ids.Contains(u.UserName!)).Select(u => new { u.UserName, u.LastName, u.FirstName }).ToListAsync(ct))
            .ToDictionary(u => u.UserName!, u => AppUser.FullName(u.LastName, u.FirstName), StringComparer.OrdinalIgnoreCase);
    }

    private static string? Name(Dictionary<string, string> names, string? user) => user is not null && names.TryGetValue(user, out var n) ? (n.Length > 0 ? n : "이름 없음") : null;

    public async Task<BoardPage?> GetAsync(string kind, int id, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await LiveAsync(ctx.BoardPosts.AsNoTracking(), kind, id, ct) is not { } p) return null;
        var files = await ctx.BoardFiles.AsNoTracking().Where(f => f.PostId == id).OrderBy(f => f.Id).ToListAsync(ct);
        var cs = await ctx.BoardComments.AsNoTracking().Where(c => c.PostId == id).OrderBy(c => c.Id).ToListAsync(ct);
        var names = await NamesAsync(ctx, cs.Select(c => c.AuthorUserName).Append(p.AuthorUserName), ct);
        BoardCommentRow Row(BoardComment c) => c.DeletedUtc is null ? new(c.Id, c.ParentId, Name(names, c.AuthorUserName), c.AuthorUserName, c.Body, c.CreatedUtc) : new(c.Id, c.ParentId, null, null, null, c.CreatedUtc);
        var live = cs.Where(c => c.DeletedUtc is null).ToList();
        var replies = live.Where(c => c.ParentId is not null).ToLookup(c => c.ParentId!.Value);
        var rows = new List<BoardCommentRow>();
        foreach (var c in cs.Where(c => c.ParentId is null && (c.DeletedUtc is null || replies.Contains(c.Id))))
        {
            rows.Add(Row(c));
            rows.AddRange(replies[c.Id].Select(Row));
        }
        return new(p, Name(names, p.AuthorUserName), files, rows, live.Count);
    }

    private static Task<BoardPost?> LiveAsync(IQueryable<BoardPost> q, string kind, int id, CancellationToken ct) =>
        q.SingleOrDefaultAsync(p => p.Id == id && p.Kind == kind && p.DeletedUtc == null, ct);

    /// <summary>조회수: 같은 사람은 하루(부서 날짜) 한 번만(R-415).</summary>
    public async Task ViewedAsync(int postId, string me, CancellationToken ct = default)
    {
        var today = Today;
        await using var ctx = db.Create();
        if (!ctx.Database.IsRelational())   // 시험용 메모리 DB
        {
            var v = await ctx.BoardViews.SingleOrDefaultAsync(x => x.PostId == postId && x.UserName == me, ct);
            if (v?.LastDate == today) return;
            if (v is null) ctx.BoardViews.Add(new BoardPostView { TenantId = tenant.Current.Id, PostId = postId, UserName = me, LastDate = today }); else v.LastDate = today;
            (await ctx.BoardPosts.SingleAsync(p => p.Id == postId, ct)).ViewCount++;
            await ctx.SaveChangesAsync(ct);
            return;
        }
        if (await ctx.BoardViews.Where(x => x.PostId == postId && x.UserName == me && x.LastDate != today).ExecuteUpdateAsync(s => s.SetProperty(x => x.LastDate, today), ct) == 0)
        {
            if (await ctx.BoardViews.AnyAsync(x => x.PostId == postId && x.UserName == me, ct)) return;
            ctx.BoardViews.Add(new BoardPostView { TenantId = tenant.Current.Id, PostId = postId, UserName = me, LastDate = today });
            try { await ctx.SaveChangesAsync(ct); }
            catch (DbUpdateException) { return; }   // 동시에 두 번 열었다 — 다른 쪽이 셌다
        }
        await ctx.BoardPosts.Where(p => p.Id == postId).ExecuteUpdateAsync(s => s.SetProperty(p => p.ViewCount, p => p.ViewCount + 1), ct);
    }

    public DateOnly Today => TenantClock.ToTenantDate(time.GetUtcNow(), tenant.Current.TimeZoneId);

    /// <summary>로그인 안 한 사람의 조회 1(하루 한 번은 화면이 쿠키로 거른다, R-415).</summary>
    public async Task GuestViewedAsync(int postId, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (ctx.Database.IsRelational()) { await ctx.BoardPosts.Where(p => p.Id == postId).ExecuteUpdateAsync(s => s.SetProperty(p => p.ViewCount, p => p.ViewCount + 1), ct); return; }
        (await ctx.BoardPosts.SingleAsync(p => p.Id == postId, ct)).ViewCount++;
        await ctx.SaveChangesAsync(ct);
    }

    // ── 쓰기 ──
    /// <summary>쓰기 · 고치기. 틀리면 안내 문장(아무것도 저장 안 함).</summary>
    public async Task<(int? Id, string? Error)> SaveAsync(string kind, int? id, string me, BoardInput input, CancellationToken ct = default)
    {
        if (!CanWrite(kind)) return (null, NotAllowed);
        var title = input.Title?.Trim() ?? "";
        var body = Text(input.Body);
        if (title.Length is 0 or > TitleMax) return (null, $"제목을 {TitleMax}자 안으로 넣어 주세요.");
        if (body.Length is 0 or > BodyMax) return (null, $"내용을 {BodyMax:N0}자 안으로 넣어 주세요.");
        var (files, fileError) = await ReadAsync(input.Files, ct);
        if (fileError is not null) return (null, fileError);
        (string Ext, string Type, byte[] Bytes)? og = null;
        if (input.Og is { Length: > 0 } ogFile)
        {
            var (read, e) = await ReadAsync([ogFile], ct);
            if (e is not null || !read[0].Type.StartsWith("image/", StringComparison.Ordinal)) return (null, "대표 이미지는 10MB 안쪽의 사진(JPG, PNG)만 돼요.");
            og = (read[0].Ext, read[0].Type, read[0].Bytes);
        }

        await using var ctx = db.Create();
        BoardPost p;
        if (id is int i)
        {
            if (await LiveAsync(ctx.BoardPosts, kind, i, ct) is not { } found) return (null, NotFound);
            if (!CanEdit(found, me)) return (null, NotAllowed);
            p = found;
        }
        else p = new BoardPost { TenantId = tenant.Current.Id, Kind = kind, Title = title, Body = body, AuthorUserName = me, ShareKey = NewKey(), CreatedUtc = Now };
        var have = id is null ? [] : await ctx.BoardFiles.Where(f => f.PostId == p.Id).ToListAsync(ct);
        var gone = have.Where(f => input.Remove.Contains(f.Id)).ToList();
        if (have.Count - gone.Count + files.Count > MaxFiles) return (null, $"파일은 글마다 {MaxFiles}개까지예요.");
        if (await OverQuotaAsync(ctx, files.Sum(f => f.Bytes.LongLength), ct)) return (null, QuotaMessage);
        if (CanManage(kind))
        {
            if (input.Pinned && !p.Pinned && await PinFullAsync(ctx, kind, ct)) return (null, PinMessage);
            (p.Pinned, p.AllowComments) = (input.Pinned, input.AllowComments);
        }
        if (id is null && !limiter.TryPost(me)) return (null, "짧은 시간에 글을 많이 올렸어요. 잠시 뒤 다시 올려 주세요.");

        (p.Title, p.Body, p.UpdatedUtc, p.UpdatedByUserName) = (title, body, Now, me);
        var oldOg = p.OgStoredName;
        if (og is { } g) p.OgStoredName = await WriteAsync(g.Ext, g.Bytes, ct);
        else if (input.OgClear) p.OgStoredName = null;
        if (id is null) ctx.BoardPosts.Add(p);
        ctx.BoardFiles.RemoveRange(gone);
        await ctx.SaveChangesAsync(ct);   // 새 글 번호
        foreach (var f in files) await AddAsync(ctx, p.Id, f, ct);
        Log(ctx, me, $"{BoardKind.Name(kind)} {(id is null ? "올림" : "고침")} {p.Id}");
        await ctx.SaveChangesAsync(ct);
        foreach (var f in gone) DeleteFile(f.StoredName);
        if (oldOg is not null && oldOg != p.OgStoredName) DeleteFile(oldOg);
        return (p.Id, null);
    }

    /// <summary>파일 하나 붙이기(화면이 하나씩 보낸다). 글을 고칠 수 있는 사람만.</summary>
    public async Task<string?> UploadAsync(string kind, int id, string me, IFormFile? file, CancellationToken ct = default)
    {
        if (file is null || file.Length == 0) return "파일이 비어 있어요.";
        await using var ctx = db.Create();
        if (await LiveAsync(ctx.BoardPosts.AsNoTracking(), kind, id, ct) is not { } p) return NotFound;
        if (!CanEdit(p, me)) return NotAllowed;
        if (await ctx.BoardFiles.CountAsync(f => f.PostId == id, ct) >= MaxFiles) return $"파일은 글마다 {MaxFiles}개까지예요.";
        var (read, error) = await ReadAsync([file], ct);
        if (error is not null) return error;
        if (await OverQuotaAsync(ctx, read[0].Bytes.LongLength, ct)) return QuotaMessage;
        await AddAsync(ctx, id, read[0], ct);
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    public async Task<bool> DeleteAsync(string kind, int id, string me, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await LiveAsync(ctx.BoardPosts, kind, id, ct) is not { } p || !CanDelete(p, me)) return false;
        (p.DeletedUtc, p.DeletedByUserName, p.Pinned) = (Now, me, false);
        Log(ctx, me, $"{BoardKind.Name(kind)} 지움 {id}");
        await ctx.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>글 화면의 고정 · 댓글 받기 단추. 틀리면 안내 문장.</summary>
    public async Task<string?> ManageAsync(string kind, int id, string me, bool? pinned, bool? allowComments, CancellationToken ct = default)
    {
        if (!CanManage(kind)) return NotAllowed;
        await using var ctx = db.Create();
        if (await LiveAsync(ctx.BoardPosts, kind, id, ct) is not { } p) return NotFound;
        if (pinned == true && !p.Pinned && await PinFullAsync(ctx, kind, ct)) return PinMessage;
        p.Pinned = pinned ?? p.Pinned;
        p.AllowComments = allowComments ?? p.AllowComments;
        Log(ctx, me, $"{BoardKind.Name(kind)} 고정 {p.Pinned} · 댓글 {p.AllowComments} {id}");
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    // ── 댓글 ──
    public async Task<string?> CommentAsync(string kind, int id, string me, int? parentId, string? body, CancellationToken ct = default)
    {
        if (!CanJoin) return NotAllowed;
        var text = Text(body);
        if (text.Length is 0 or > CommentMax) return $"댓글을 {CommentMax:N0}자 안으로 넣어 주세요.";
        await using var ctx = db.Create();
        if (await LiveAsync(ctx.BoardPosts.AsNoTracking(), kind, id, ct) is not { } p) return NotFound;
        if (!p.AllowComments) return "댓글을 받지 않는 글이에요.";
        if (parentId is int pid && !await ctx.BoardComments.AnyAsync(c => c.Id == pid && c.PostId == id && c.ParentId == null && c.DeletedUtc == null, ct)) return "이미 지워진 댓글이에요.";
        if (!limiter.TryComment(me)) return "짧은 시간에 댓글을 많이 달았어요. 잠시 뒤 다시 달아 주세요.";
        ctx.BoardComments.Add(new BoardComment { TenantId = tenant.Current.Id, PostId = id, ParentId = parentId, AuthorUserName = me, Body = text, CreatedUtc = Now });
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    public async Task<bool> DeleteCommentAsync(string kind, int id, int commentId, string me, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await LiveAsync(ctx.BoardPosts.AsNoTracking(), kind, id, ct) is null) return false;
        if (await ctx.BoardComments.SingleOrDefaultAsync(c => c.Id == commentId && c.PostId == id && c.DeletedUtc == null, ct) is not { } c || !CanDeleteComment(c.AuthorUserName, me)) return false;
        c.DeletedUtc = Now;
        await ctx.SaveChangesAsync(ct);
        return true;
    }

    // ── 파일 · 전달 주소 ──
    /// <summary>첨부 열기: 읽을 수 있는 사람만, 지우지 않은 글의 파일만.</summary>
    public async Task<(string Path, BoardFile File)?> OpenAsync(string kind, int fileId, CancellationToken ct = default)
    {
        if (!CanRead) return null;
        await using var ctx = db.Create();
        var f = await ctx.BoardFiles.AsNoTracking().SingleOrDefaultAsync(x => x.Id == fileId, ct);
        if (f is null || f.TenantId != tenant.Current.Id || await LiveAsync(ctx.BoardPosts.AsNoTracking(), kind, f.PostId, ct) is null) return null;
        var path = Path.Combine(Dir, f.StoredName);
        return File.Exists(path) ? (path, f) : null;
    }

    /// <summary>전달 주소의 글(카톡 미리보기용, R-416).</summary>
    public async Task<BoardPost?> SharedAsync(string key, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.BoardPosts.AsNoTracking().SingleOrDefaultAsync(p => p.ShareKey == key && p.DeletedUtc == null, ct);
    }

    /// <summary>카톡 미리보기 그림 주소: 고른 대표 이미지, 없으면 종류별 기본 그림.</summary>
    public static string OgUrl(BoardPost p, string slug) => p.OgStoredName is { } og ? $"/{slug}/s/{p.ShareKey}/image?v={og[..8]}" : $"/images/og-{p.Kind}.png?v=2";

    public string? OgPath(BoardPost p) => p.OgStoredName is { } n && Path.Combine(Dir, n) is var path && File.Exists(path) ? path : null;

    // ── 도움 ──
    private static string Text(string? s) => (s ?? "").Replace("\r\n", "\n").Trim();
    private static string NewKey() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(12)).Replace('+', '-').Replace('/', '_');
    private const string QuotaMessage = "이 부서의 파일 공간이 가득 찼어요. 관리자에게 알려 주세요.";
    private static readonly string PinMessage = $"고정은 {MaxPinned}개까지예요. 다른 글의 고정을 먼저 풀어 주세요.";

    private static async Task<bool> PinFullAsync(AppDbContext ctx, string kind, CancellationToken ct) =>
        await ctx.BoardPosts.CountAsync(p => p.Kind == kind && p.Pinned && p.DeletedUtc == null, ct) >= MaxPinned;

    private async Task<bool> OverQuotaAsync(AppDbContext ctx, long add, CancellationToken ct) =>
        add > 0 && (await ctx.BoardFiles.SumAsync(f => (long?)f.Size, ct) ?? 0) + add > QuotaBytes;

    private sealed record ReadFile(string Name, string Ext, string Type, byte[] Bytes);

    private static async Task<(List<ReadFile> Files, string? Error)> ReadAsync(IReadOnlyList<IFormFile> files, CancellationToken ct)
    {
        var read = new List<ReadFile>();
        var incoming = files.Where(f => f.Length > 0).ToList();
        if (incoming.Count > MaxFiles) return (read, $"파일은 글마다 {MaxFiles}개까지예요.");
        foreach (var f in incoming)
        {
            var name = Path.GetFileName(f.FileName.Replace('\\', '/'));
            if (f.Length > MaxBytes) return (read, $"「{name}」 파일이 10MB를 넘어요.");
            var bytes = new byte[f.Length];
            await using (var s = f.OpenReadStream()) await s.ReadExactlyAsync(bytes, ct);
            if (BoardFiles.Check(name, bytes) is not { } k) return (read, $"「{name}」 파일은 올릴 수 없어요. 사진(JPG, PNG), PDF, 한글, 워드, 엑셀, 파워포인트, TXT만 돼요.");
            if (name.Length > 200) name = name[..(199 - k.Ext.Length)] + "." + k.Ext;
            read.Add(new(name, k.Ext, k.Type, k.Bytes));
        }
        return (read, null);
    }

    private async Task AddAsync(AppDbContext ctx, int postId, ReadFile f, CancellationToken ct) =>
        ctx.BoardFiles.Add(new BoardFile { TenantId = tenant.Current.Id, PostId = postId, FileName = f.Name, StoredName = await WriteAsync(f.Ext, f.Bytes, ct), ContentType = f.Type, Size = f.Bytes.LongLength });

    private async Task<string> WriteAsync(string ext, byte[] bytes, CancellationToken ct)
    {
        Directory.CreateDirectory(Dir);
        var stored = $"{Guid.NewGuid():N}.{ext}";
        await File.WriteAllBytesAsync(Path.Combine(Dir, stored), bytes, ct);
        return stored;
    }

    private void DeleteFile(string stored)
    {
        var p = Path.Combine(Dir, stored);
        if (File.Exists(p)) File.Delete(p);
    }

    private void Log(AppDbContext ctx, string actor, string detail) =>
        ctx.AuditLogs.Add(new AuditLog { OccurredUtc = Now, ActorUserName = actor, Action = LogAction, TenantId = tenant.Current.Id, Detail = detail });
}
