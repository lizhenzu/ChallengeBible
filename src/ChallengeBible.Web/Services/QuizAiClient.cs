using System.Text.Json;
using Anthropic;
using Anthropic.Exceptions;
using Anthropic.Helpers;
using Anthropic.Models.Beta.Messages;

namespace ChallengeBible.Web.Services;

public sealed record QuizAiReply(string Json, string Model, long InputTokens, long OutputTokens);

/// <summary>사용자에게 그대로 보여 줄 수 있는 실패 이유. 키 · 본문은 담지 않는다.</summary>
public sealed class QuizAiException(string message) : Exception(message);

public interface IQuizAiClient
{
    Task<QuizAiReply> AskAsync(string apiKey, string model, string system, string user, CancellationToken ct);
}

/// <summary>클로드 Messages API 호출(공식 SDK, ADR 0164). 답은 정해진 JSON 모양으로만 받는다. 키와 글은 로그에 남기지 않는다.</summary>
public sealed class ClaudeQuizAiClient(IHttpClientFactory http, ILogger<ClaudeQuizAiClient> log) : IQuizAiClient
{
    public const string HttpName = "claude";
    private const string FallbackBeta = "server-side-fallback-2026-07-01";
    private const int MaxTokens = 32000;

    private static readonly Dictionary<string, JsonElement> Schema = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>("""
        {
          "type": "object", "additionalProperties": false, "required": ["items"],
          "properties": { "items": { "type": "array", "items": {
            "type": "object", "additionalProperties": false,
            "required": ["type", "verse", "background", "question", "choices", "correctNumber", "hint"],
            "properties": {
              "type": { "type": "string", "enum": __TYPES__ },
              "verse": { "type": "string", "description": "정답의 근거 절. 예: 시편 23편 4절" },
              "background": { "type": "string" },
              "question": { "type": "string" },
              "choices": { "type": "array", "items": { "type": "string" }, "description": "보기 4개. 번호는 붙이지 않는다" },
              "correctNumber": { "type": "integer", "enum": [1, 2, 3, 4] },
              "hint": { "type": "string" }
            } } } }
        }
        """.Replace("__TYPES__", JsonSerializer.Serialize(QuizAiService.Types)))!;

    public async Task<QuizAiReply> AskAsync(string apiKey, string model, string system, string user, CancellationToken ct)
    {
        var client = new AnthropicClient { ApiKey = apiKey, BaseUrl = "https://api.anthropic.com", HttpClient = http.CreateClient(HttpName) };
        var request = new MessageCreateParams
        {
            Model = model,
            MaxTokens = MaxTokens,
            System = system,
            Messages = [new BetaUserMessageParam { Content = user }],
            OutputConfig = new BetaOutputConfig { Effort = Effort.Medium, Format = new BetaJsonOutputFormat { Schema = Schema } },
            Betas = [FallbackBeta],
            Fallbacks = new Default(),   // 안전 장치가 잘못 막으면 다른 모델이 이어서 답한다
        };
        try
        {
            var m = await client.Beta.Messages.CreateStreaming(request, ct).Aggregate();
            var stop = m.StopReason?.Raw();
            if (stop != "end_turn")
            {
                log.LogWarning("클로드가 문제를 끝까지 만들지 못했습니다. stop_reason={Stop}", stop);
                throw new QuizAiException(stop == "refusal" ? "AI가 이 본문으로는 문제를 만들지 않았어요. 출제 지시문을 확인해 주세요." : "AI가 답을 끝까지 쓰지 못했어요. 다시 눌러 주세요.");
            }
            var text = m.Content.Select(b => b.Value).OfType<BetaTextBlock>().LastOrDefault()?.Text ?? "";
            return new(text, m.Model.Raw(), m.Usage.InputTokens, m.Usage.OutputTokens);
        }
        catch (AnthropicUnauthorizedException e) { throw Fail(e, "API 키가 맞지 않아요. AI 출제 설정에서 키를 다시 넣어 주세요."); }
        catch (AnthropicForbiddenException e) { throw Fail(e, "이 API 키로는 쓸 수 없어요. 클로드 콘솔에서 키 권한을 확인해 주세요."); }
        catch (AnthropicNotFoundException e) { throw Fail(e, "고른 AI 모델을 쓸 수 없어요. AI 출제 설정에서 모델을 바꿔 주세요."); }
        catch (AnthropicRateLimitException e) { throw Fail(e, "요청이 너무 많아요. 잠시 뒤 다시 눌러 주세요."); }
        catch (Anthropic5xxException e) { throw Fail(e, "AI 서버가 바빠요. 잠시 뒤 다시 눌러 주세요."); }
        catch (AnthropicApiException e) when ((int)e.StatusCode == 402 || e.Message.Contains("credit balance", StringComparison.OrdinalIgnoreCase)) { throw Fail(e, "클로드 크레딧이 부족해요. 클로드 콘솔에서 충전해 주세요."); }
        catch (AnthropicApiException e) { throw Fail(e, $"AI가 요청을 받지 않았어요(오류 {(int)e.StatusCode})."); }
        catch (AnthropicSseException e) { throw Fail(e, "AI 서버가 바빠요. 잠시 뒤 다시 눌러 주세요."); }
        catch (AnthropicIOException e) { throw Fail(e, "AI 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
        catch (HttpRequestException e) { throw Fail(e, "AI 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
    }

    private QuizAiException Fail(Exception e, string message)
    {
        log.LogWarning("클로드 호출 실패 {Kind} HTTP {Status}", e.GetType().Name, e is AnthropicApiException a ? (int)a.StatusCode : 0);
        return new QuizAiException(message);
    }
}
