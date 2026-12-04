namespace ChallengeBible.Web.Services;

/// <summary>하루에 한 번 30일 지난 쪽지를 지운다(R-387). 쪽지함을 열 때도 같이 지우므로 이 일꾼이 쉬어도 보이는 것은 같다.</summary>
public sealed class MessagePurgeService(IServiceScopeFactory scopes, ILogger<MessagePurgeService> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                var n = await scope.ServiceProvider.GetRequiredService<MessageService>().PurgeExpiredAsync(stop);
                if (n > 0) log.LogInformation("30일 지난 쪽지 {Count}통을 지웠습니다.", n);
            }
            catch (OperationCanceledException) { return; }
            catch (Exception e) { log.LogWarning(e, "쪽지 정리에 실패했습니다. 내일 다시 합니다."); }
            try { await Task.Delay(TimeSpan.FromHours(24), stop); } catch (OperationCanceledException) { return; }
        }
    }
}
