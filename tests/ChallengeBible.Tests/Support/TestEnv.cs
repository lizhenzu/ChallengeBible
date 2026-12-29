using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.FileProviders;

namespace ChallengeBible.Tests.Support;

/// <summary>서비스를 직접 만드는 시험용 개발 환경 값.</summary>
internal sealed class TestEnv : IWebHostEnvironment
{
    public static readonly TestEnv Dev = new();
    public string EnvironmentName { get; set; } = "Development";
    public string ApplicationName { get; set; } = "ChallengeBible.Tests";
    public string WebRootPath { get; set; } = "";
    public string ContentRootPath { get; set; } = "";
    public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
}
