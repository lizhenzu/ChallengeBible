using System.Net;
using System.Net.Http.Headers;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>부서 공지사항 · 게시판(ADR 0179): R-414 권한 · 격리, R-415 조회수, R-416 첨부 · 전달 주소.</summary>
public partial class BoardTests : IClassFixture<WebApplicationFactory<Program>>, IDisposable
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly string _dir = Path.Combine(Path.GetTempPath(), "cb-board-" + Guid.NewGuid().ToString("N"));
    private readonly Tenant _kids, _infant;
    private static readonly byte[] Pdf = "%PDF-1.4 test"u8.ToArray();
    /// <summary>EXIF(방향 6 + GPS 라는 글자) · 그림 끝 뒤에 붙은 자료가 있는 작은 JPEG.</summary>
    private static readonly byte[] Jpg =
    [
        0xFF, 0xD8, 0xFF, 0xE1, 0, 37, .. "Exif\0\0"u8, .. "MM"u8, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0, .. "GPS"u8,
        0xFF, 0xC0, 0, 4, 1, 2, 0xFF, 0xDA, 0, 4, 1, 2, 9, 0xFF, 0, 8, 0xFF, 0xD9, .. "SECRET"u8,
    ];

    public BoardTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b =>
        {
            b.UseSetting("Boards:Dir", _dir);
            b.ConfigureServices(s =>
            {
                s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
                s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
                s.RemoveAll<TimeProvider>();
                s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
            });
        });
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        _infant = InMemoryDb.SeedTenant(_db, "jamsil-infant", "JSINFA");
    }

    public void Dispose() { if (Directory.Exists(_dir)) Directory.Delete(_dir, true); }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private HttpClient Guest() => _app.CreateClient(new() { AllowAutoRedirect = false });

    private async Task<HttpClient> Member(string email, int tenantId, params string[] roles)
    {
        var c = Guest();
        var html = await c.GetStringAsync("/account/signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value,
            ["DisplayName"] = "김" + email, ["Email"] = email + "@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        string id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.Users.Single(a => a.Email == email + "@example.com").UserName!;
        InMemoryDb.SeedMembership(_db, tenantId, id, MembershipStatus.Approved, roles);
        return c;
    }

    private static async Task<HttpResponseMessage> Send(HttpClient c, string url, Dictionary<string, string> form, params (string Field, string Name, byte[] Bytes)[] files)
    {
        var m = new MultipartFormDataContent { { new StringContent(TokenRx().Match(await c.GetStringAsync("/account/signup")).Groups[1].Value), "__RequestVerificationToken" } };
        foreach (var (k, v) in form) m.Add(new StringContent(v), k);
        foreach (var (field, name, bytes) in files)
        {
            var f = new ByteArrayContent(bytes);
            f.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
            m.Add(f, field, name);
        }
        return await c.PostAsync(url, m);
    }

    private static Dictionary<string, string> Text(string title, params string[] on)
    {
        var d = new Dictionary<string, string> { ["title"] = title, ["body"] = title + " 내용", ["allow"] = "true" };
        foreach (var o in on) d[o] = "true";
        return d;
    }

    private BoardPost Post(string title) { using var raw = InMemoryDb.Raw(_db); return raw.BoardPosts.Single(p => p.Title == title); }
    private static async Task<string> Html(HttpClient c, string url) => WebUtility.HtmlDecode(await c.GetStringAsync(url));

    [Fact]
    public async Task R_414_공지는_교사가_게시판은_회원이_쓰고_보기는_누구나()
    {
        var teacher = await Member("t1", _kids.Id, Roles.Teacher);
        var student = await Member("s1", _kids.Id, Roles.Participant);
        var other = await Member("o1", _infant.Id, Roles.Teacher, Roles.TenantAdmin);
        Assert.Equal(HttpStatusCode.Redirect, (await Send(teacher, "/jamsil-kids/notice/edit", Text("겨울 성경학교", "pinned"))).StatusCode);
        var denied = await Send(student, "/jamsil-kids/notice/edit", Text("학생 공지"));
        Assert.StartsWith("/account/denied", denied.Headers.Location!.PathAndQuery);
        await Send(student, "/jamsil-kids/board/edit", Text("학생 글", "pinned"));
        Assert.False(Post("학생 글").Pinned);   // 게시판 고정은 관리자만
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(2, raw.BoardPosts.Count());

        var notice = Post("겨울 성경학교");
        Assert.Equal((_kids.Id, true), (notice.TenantId, notice.Pinned));
        var list = await Html(student, "/jamsil-kids/notice");
        Assert.Contains("겨울 성경학교", list);
        Assert.DoesNotContain("학생 글", list);      // 두 게시판은 따로
        Assert.DoesNotContain("글쓰기", list);
        Assert.Contains("글쓰기", await Html(student, "/jamsil-kids/board"));
        Assert.Equal(HttpStatusCode.NotFound, (await student.GetAsync($"/jamsil-kids/board/{notice.Id}")).StatusCode);

        // 로그인 안 한 사람 · 다른 부서도 보지만(ADR 0180) 쓰지는 못한다 — 다른 부서의 관리자라도
        var url = $"/jamsil-kids/notice/{notice.Id}";
        await Send(student, url + "?handler=Comment", new() { ["body"] = "보이는 댓글" });
        int comment;
        using (var raw = InMemoryDb.Raw(_db)) comment = raw.BoardComments.Single().Id;
        foreach (var c in new[] { Guest(), other })
        {
            var r = await c.GetAsync(url);
            var html = WebUtility.HtmlDecode(await r.Content.ReadAsStringAsync());
            foreach (var seen in new[] { "겨울 성경학교 내용", "김t1", "보이는 댓글" }) Assert.Contains(seen, html);
            foreach (var no in new[] { "handler=Comment", "handler=Delete", "handler=Manage", "/edit" }) Assert.DoesNotContain(no, html);
            Assert.Contains("noindex", r.Headers.GetValues("X-Robots-Tag").Single());
            foreach (var kind in new[] { "notice", "board" }) Assert.DoesNotContain("글쓰기", await Html(c, "/jamsil-kids/" + kind));
            Assert.Equal(HttpStatusCode.Redirect, (await c.GetAsync("/jamsil-kids/board/edit")).StatusCode);
            await Send(c, "/jamsil-kids/board/edit", Text("바깥 글"));
            await Send(c, url + "?handler=Comment", new() { ["body"] = "바깥 댓글" });
            await Send(c, url + "?handler=DeleteComment", new() { ["comment"] = comment.ToString() });
            await Send(c, url + "?handler=Manage", new() { ["pinned"] = "false" });
            await Send(c, url + "?handler=Delete", []);
        }
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal(2, raw.BoardPosts.Count());
            Assert.Null(raw.BoardComments.Single().DeletedUtc);
        }
        Assert.Equal((true, null), (Post("겨울 성경학교").Pinned, Post("겨울 성경학교").DeletedUtc));
        Assert.Contains("로그인하고 댓글 쓰기", await Html(Guest(), url));
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/jamsil-infant/notice/{notice.Id}")).StatusCode);
    }

    [Fact]
    public async Task R_414_주소_대소문자나_폼_값으로_공지_권한을_비켜_갈_수_없다()
    {
        var student = await Member("s10", _kids.Id, Roles.Participant);
        foreach (var url in new[] { "/jamsil-kids/Notice", "/jamsil-kids/Notice/edit", "/jamsil-kids/BOARD" })
            Assert.Equal(HttpStatusCode.NotFound, (await student.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Send(student, "/jamsil-kids/Notice/edit", Text("대문자 공지"))).StatusCode);
        foreach (var kind in new[] { "notice", "Notice", "xxx" })
        {
            var form = Text("폼 " + kind);
            form["kind"] = kind;
            Assert.Equal(HttpStatusCode.Redirect, (await Send(student, "/jamsil-kids/board/edit", form)).StatusCode);
        }
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(3, raw.BoardPosts.Count());
        Assert.All(raw.BoardPosts, p => Assert.Equal("board", p.Kind));
    }

    [Fact]
    public async Task R_414_게시판_글은_글쓴이만_고치고_관리자는_지운다()
    {
        var a = await Member("s2", _kids.Id, Roles.Participant);
        var b = await Member("s3", _kids.Id, Roles.Participant);
        var teacher = await Member("t2", _kids.Id, Roles.Teacher);
        var admin = await Member("a2", _kids.Id, Roles.Teacher, Roles.TenantAdmin);
        await Send(a, "/jamsil-kids/board/edit", Text("내 글"));
        var id = Post("내 글").Id;
        foreach (var c in new[] { b, teacher, admin })
            Assert.NotEqual(HttpStatusCode.OK, (await Send(c, $"/jamsil-kids/board/edit/{id}", Text("바꿈"))).StatusCode);
        foreach (var c in new[] { b, teacher }) await Send(c, $"/jamsil-kids/board/{id}?handler=Delete", []);
        Assert.Null(Post("내 글").DeletedUtc);
        await Send(a, $"/jamsil-kids/board/edit/{id}", Text("고친 글"));
        await Send(admin, $"/jamsil-kids/board/{id}?handler=Delete", []);
        Assert.NotNull(Post("고친 글").DeletedUtc);   // 줄은 남는다
        Assert.Equal(HttpStatusCode.NotFound, (await a.GetAsync($"/jamsil-kids/board/{id}")).StatusCode);
        Assert.DoesNotContain("고친 글", await Html(a, "/jamsil-kids/board"));
    }

    [Fact]
    public async Task R_414_댓글과_답글_지우기_막기()
    {
        var teacher = await Member("t3", _kids.Id, Roles.Teacher);
        var s = await Member("s4", _kids.Id, Roles.Participant);
        var x = await Member("s5", _kids.Id, Roles.Participant);
        await Send(teacher, "/jamsil-kids/notice/edit", Text("댓글 글"));
        var url = $"/jamsil-kids/notice/{Post("댓글 글").Id}";
        await Send(s, url + "?handler=Comment", new() { ["body"] = "<b>준비물</b> 있나요" });
        BoardComment c;
        using (var raw = InMemoryDb.Raw(_db)) c = raw.BoardComments.Single();
        await Send(teacher, url + "?handler=Comment", new() { ["body"] = "성경책이요", ["parent"] = c.Id.ToString() });
        int reply;
        using (var raw = InMemoryDb.Raw(_db)) reply = raw.BoardComments.Single(r => r.ParentId == c.Id).Id;
        await Send(s, url + "?handler=Comment", new() { ["body"] = "답글의 답글", ["parent"] = reply.ToString() });   // 한 단계만
        Assert.Contains("&lt;b&gt;", await s.GetStringAsync(url));   // 글자로만
        await Send(x, url + "?handler=DeleteComment", new() { ["comment"] = c.Id.ToString() });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal((2, 0), (raw.BoardComments.Count(), raw.BoardComments.Count(r => r.DeletedUtc != null)));
        await Send(s, url + "?handler=DeleteComment", new() { ["comment"] = c.Id.ToString() });
        var html = await Html(s, url);
        Assert.Contains("삭제된 댓글", html);
        Assert.Contains("성경책이요", html);
        Assert.DoesNotContain("준비물", html);

        await Send(s, url + "?handler=Manage", new() { ["allow"] = "false" });
        Assert.True(Post("댓글 글").AllowComments);
        await Send(teacher, url + "?handler=Manage", new() { ["allow"] = "false" });
        await Send(s, url + "?handler=Comment", new() { ["body"] = "막힌 뒤" });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(2, raw.BoardComments.Count());
    }

    [Fact]
    public async Task R_415_조회수는_한_사람_하루_한_번_부서홈에는_마지막_글과_조회수()
    {
        var teacher = await Member("t4", _kids.Id, Roles.Teacher);
        var s = await Member("s6", _kids.Id, Roles.Participant);
        await Send(teacher, "/jamsil-kids/notice/edit", Text("마지막 공지"));
        var p = Post("마지막 공지");
        foreach (var c in new[] { s, s, teacher }) await c.GetAsync($"/jamsil-kids/notice/{p.Id}");
        Assert.Equal(2, Post("마지막 공지").ViewCount);
        await Guest().GetAsync($"/jamsil-kids/s/{p.ShareKey}");   // 카톡 미리보기는 세지 않는다
        var bot = Guest();
        bot.DefaultRequestHeaders.UserAgent.ParseAdd("kakaotalk-scrap/1.0");
        await bot.GetAsync($"/jamsil-kids/notice/{p.Id}");
        Assert.Equal(2, Post("마지막 공지").ViewCount);
        var g = Guest();
        for (var i = 0; i < 2; i++) await g.GetAsync($"/jamsil-kids/notice/{p.Id}");   // 로그인 안 한 사람도 하루 한 번
        Assert.Equal(3, Post("마지막 공지").ViewCount);

        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(t => t.Id == _kids.Id).MissionBookEnabled = true; raw.SaveChanges(); }
        var home = await Html(s, "/jamsil-kids/welcome");
        Assert.Contains("<span>마지막 공지</span><em>조회 3</em>", home);
        Assert.Contains("자유게시판", home);
        Assert.Contains("data-id=\"board\" href=\"/jamsil-kids/board\"", home);
        Assert.Equal(["notice", "board", "mission", "bulletin", "word", "family", "praise", "album", "about"], Regex.Matches(home, "data-id=\"([a-z]+)\"").Select(m => m.Groups[1].Value));   // 2026-12-30 사용자 순서
        Assert.Contains(">주보</span>", home);
        Assert.DoesNotContain("마지막 공지", await Html(bot, "/jamsil-kids/welcome"));   // 검색 로봇에게는 글 제목을 빼고
        var guest = await Html(Guest(), "/jamsil-kids/welcome");
        Assert.Contains("<span>마지막 공지</span><em>조회 3</em>", guest);
        Assert.Contains("data-id=\"notice\" href=\"/jamsil-kids/notice\"", guest);
    }

    [Fact]
    public async Task R_416_첨부는_허용한_파일만_올리고_누구나_연다()
    {
        var s = await Member("s7", _kids.Id, Roles.Participant);
        var other = await Member("o7", _infant.Id, Roles.Teacher);
        foreach (var (name, bytes) in new[] { ("a.exe", Pdf), ("a.html", Pdf), ("a.jpg", Pdf), ("a.docx", Pdf), ("a.zip", Pdf) })
        {
            var bad = await Send(s, "/jamsil-kids/board/edit", Text("나쁜 파일"), ("files", name, bytes));
            Assert.Contains("올릴 수 없어요", await bad.Content.ReadAsStringAsync());
        }
        using (var raw = InMemoryDb.Raw(_db)) Assert.Empty(raw.BoardPosts.ToList());

        await Send(s, "/jamsil-kids/board/edit", Text("파일 글"), ("files", "일정표.pdf", Pdf), ("files", "사진.jpg", Jpg));
        var id = Post("파일 글").Id;
        for (var i = 0; i < 4; i++) await Send(s, $"/jamsil-kids/board/edit/{id}?handler=Upload", [], ("file", $"메모{i}.txt", "글"u8.ToArray()));
        List<BoardFile> files;
        using (var raw = InMemoryDb.Raw(_db)) files = raw.BoardFiles.OrderBy(f => f.Id).ToList();
        Assert.Equal(BoardService.MaxFiles, files.Count);
        Assert.All(files, f => Assert.True(File.Exists(Path.Combine(_dir, _kids.Id.ToString(), f.StoredName))));

        var pdf = await s.GetAsync($"/jamsil-kids/board/file/{files[0].Id}");
        Assert.Equal(("application/pdf", "nosniff"), (pdf.Content.Headers.ContentType!.MediaType, pdf.Headers.GetValues("X-Content-Type-Options").Single()));
        Assert.Null(pdf.Content.Headers.ContentDisposition);
        Assert.Equal("attachment", (await s.GetAsync($"/jamsil-kids/board/file/{files[0].Id}?dl=1")).Content.Headers.ContentDisposition!.DispositionType);
        Assert.Equal("attachment", (await s.GetAsync($"/jamsil-kids/board/file/{files[2].Id}")).Content.Headers.ContentDisposition!.DispositionType);
        Assert.Equal(HttpStatusCode.OK, (await Guest().GetAsync($"/jamsil-kids/board/file/{files[0].Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/jamsil-infant/board/file/{files[0].Id}")).StatusCode);
        await Send(s, $"/jamsil-kids/board/{id}?handler=Delete", []);
        Assert.Equal(HttpStatusCode.NotFound, (await Guest().GetAsync($"/jamsil-kids/board/file/{files[0].Id}")).StatusCode);
    }

    [Fact]
    public void R_416_사진은_위치_정보와_뒤에_붙은_자료를_지우고_방향만_남긴다()
    {
        var clean = BoardFiles.Check("a.JPG", Jpg)!.Value.Bytes;
        var text = System.Text.Encoding.Latin1.GetString(clean);
        Assert.DoesNotContain("GPS", text);
        Assert.DoesNotContain("SECRET", text);
        Assert.Contains("Exif", text);
        Assert.Equal([0xFF, 0xC0, 0, 4, 1, 2, 0xFF, 0xDA, 0, 4, 1, 2, 9, 0xFF, 0, 8, 0xFF, 0xD9], clean[^18..]);
        Assert.Equal(clean, BoardFiles.CleanJpeg(clean));   // 다시 해도 같다 = 새 EXIF 도 바르게 읽힌다
        Assert.Null(BoardFiles.CleanJpeg([0xFF, 0xD8, 0xFF, 0xE0, 1, 2]));
    }

    [Fact]
    public async Task R_416_전달_주소는_미리보기에_제목과_대표_이미지만_누르면_글로()
    {
        var teacher = await Member("t8", _kids.Id, Roles.Teacher);
        await Send(teacher, "/jamsil-kids/notice/edit", new() { ["title"] = "전달 공지", ["body"] = "비밀 내용", ["allow"] = "true" }, ("files", "비밀파일.pdf", Pdf));
        var p = Post("전달 공지");
        var url = $"/jamsil-kids/s/{p.ShareKey}";
        Assert.Contains($"http://localhost{url}\"", await teacher.GetStringAsync($"/jamsil-kids/notice/{p.Id}"));
        var r = await Guest().GetAsync(url);
        var html = WebUtility.HtmlDecode(await r.Content.ReadAsStringAsync());
        Assert.Contains("noindex", r.Headers.GetValues("X-Robots-Tag").Single());
        Assert.Contains("property=\"og:title\" content=\"전달 공지\"", html);
        Assert.Contains("/images/og-notice.png", html);
        Assert.Contains($"href=\"/jamsil-kids/notice/{p.Id}\" data-go", html);
        foreach (var hidden in new[] { "비밀 내용", "비밀파일", "김t8" }) Assert.DoesNotContain(hidden, html);
        Assert.Equal($"/jamsil-kids/notice/{p.Id}", (await teacher.GetAsync(url)).Headers.Location!.OriginalString);
        Assert.Contains("property=\"og:title\" content=\"전달 공지\"", await Html(Guest(), $"/jamsil-kids/notice/{p.Id}"));   // 글 주소를 그대로 붙여도 나온다
        Assert.Equal(HttpStatusCode.NotFound, (await Guest().GetAsync($"/jamsil-infant/s/{p.ShareKey}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Guest().GetAsync(url + "/image")).StatusCode);

        await Send(teacher, $"/jamsil-kids/notice/edit/{p.Id}", Text("전달 공지"), ("og", "대표.jpg", Jpg));
        Assert.Contains($"{url}/image?v=", await Guest().GetStringAsync(url));
        Assert.Equal("image/jpeg", (await Guest().GetAsync(url + "/image")).Content.Headers.ContentType!.MediaType);
        await Send(teacher, $"/jamsil-kids/notice/{p.Id}?handler=Delete", []);
        Assert.Equal(HttpStatusCode.NotFound, (await Guest().GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Guest().GetAsync(url + "/image")).StatusCode);
    }

    [Fact]
    public async Task R_414_검색_쪽_고정_한도_도배()
    {
        var teacher = await Member("t9", _kids.Id, Roles.Teacher);
        using (var raw = InMemoryDb.Raw(_db))
        {
            for (var i = 0; i < 25; i++)
                raw.BoardPosts.Add(new BoardPost { TenantId = _kids.Id, Kind = "notice", Title = $"글{i:00}", Body = i == 3 ? "찾을말" : "내용", ShareKey = $"key{i:0000000000000}", Pinned = i < 3, CreatedUtc = new DateTime(2025, 1, 1).AddDays(i) });
            raw.SaveChanges();
        }
        var first = await Html(teacher, "/jamsil-kids/notice");
        Assert.True(first.IndexOf("글02", StringComparison.Ordinal) < first.IndexOf("글24", StringComparison.Ordinal));   // 고정이 위
        Assert.DoesNotContain("글03", first);
        Assert.Contains("글03", await Html(teacher, "/jamsil-kids/notice?p=2"));
        var found = await Html(teacher, "/jamsil-kids/notice?q=" + Uri.EscapeDataString("찾을말"));
        Assert.Contains("글03", found);
        Assert.DoesNotContain("글04", found);
        Assert.Contains("고정은 3개까지", await (await Send(teacher, "/jamsil-kids/notice/edit", Text("네 번째", "pinned"))).Content.ReadAsStringAsync());
        for (var i = 0; i < BoardLimiter.Posts; i++) Assert.Equal(HttpStatusCode.Redirect, (await Send(teacher, "/jamsil-kids/notice/edit", Text($"새{i}"))).StatusCode);
        Assert.Contains("많이 올렸어요", await (await Send(teacher, "/jamsil-kids/notice/edit", Text("도배"))).Content.ReadAsStringAsync());
    }
}
