using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>화면 확인용(ScreenDump 와 같은 방식): CB_SCREENS_DIR 이 있을 때만 가입 흐름 S1 ~ S6 HTML 을 저장한다. 평소엔 아무것도 안 한다.</summary>
public partial class SignupScreenDump(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    [Fact]
    public async Task 가입_흐름_화면_저장()
    {
        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("CB_SCREENS_DIR"))) return;
        var db = InMemoryDb.NewName();
        var app = factory.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        var kids = InMemoryDb.SeedTenant(db, "kids", "KIDS01");
        var high = InMemoryDb.SeedTenant(db, "high", "HIGH01");
        using (var raw = InMemoryDb.Raw(db))
        {
            raw.Tenants.Single(t => t.Id == kids.Id).Name = "잠실새내교회 청년부";
            raw.Tenants.Single(t => t.Id == high.Id).Name = "잠실새내교회 장년부";
            foreach (var t in raw.Tenants) t.JoinListed = true;
            raw.People.Add(new Person { TenantId = kids.Id, Name = "홍길동", RoleCode = "T1001", BirthMonth = 3, BirthDay = 14, CreatedUtc = DateTime.UtcNow });
            raw.People.Add(new Person { TenantId = high.Id, Name = "홍길동", RoleCode = "T1001", BirthMonth = 7, BirthDay = 2, CreatedUtc = DateTime.UtcNow });
            raw.SaveChanges();
        }
        var c = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await ScreenDump.Write(await c.GetStringAsync("/account/login"), "s1-login");
        var h = await c.GetStringAsync("/account/signup");
        await ScreenDump.Write(h, "s2-signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        { ["__RequestVerificationToken"] = TokenRx().Match(h).Groups[1].Value, ["DisplayName"] = "홍길동", ["Email"] = "gd@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234" }));
        await ScreenDump.Write(await c.GetStringAsync("/account/onboard"), "s3-onboard");
        await ScreenDump.Write(await c.GetStringAsync("/account/match"), "s4-match");
        await ScreenDump.Write(await c.GetStringAsync("/account/done"), "s6-done");
    }
}
