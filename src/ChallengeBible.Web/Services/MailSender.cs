using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace ChallengeBible.Web.Services;

/// <summary>보낼 메일 한 통.</summary>
public sealed record MailData(string To, string ToName, string Subject, string Text, string Html);

/// <summary>메일 보내기(ADR 0158). 시험에서는 가짜로 바꿔 끼운다.</summary>
public interface IMailSender
{
    /// <summary>보냈으면 true. 설정이 없거나 실패하면 false(오류는 밖으로 던지지 않는다 — 화면은 성공 · 실패와 상관없이 똑같다).</summary>
    Task<bool> SendAsync(MailData mail, CancellationToken ct = default);
}

/// <summary>
/// SMTP 로 보낸다(SmarterASP 메일: mail5006.site4now.net 587 STARTTLS, 보내는 계정 no-reply@wordcamp.co.kr).
/// 설정 <c>Mail:Host</c> · <c>Mail:Port</c> · <c>Mail:User</c> · <c>Mail:Password</c>(비밀 값 — Git 에 두지 않는다, X-21) · <c>Mail:From</c> · <c>Mail:FromName</c>.
/// 호스트 · 계정 · 비밀번호 중 하나라도 없으면 보내지 않고 기록만 남긴다.
/// </summary>
public sealed class SmtpMailSender(IConfiguration config, ILogger<SmtpMailSender> log) : IMailSender
{
    public async Task<bool> SendAsync(MailData mail, CancellationToken ct = default)
    {
        var host = config["Mail:Host"];
        var user = config["Mail:User"];
        var password = config["Mail:Password"];
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user) || string.IsNullOrEmpty(password))
        {
            log.LogWarning("메일 설정(Mail:Host · User · Password)이 없어 메일을 보내지 않았어요.");
            return false;
        }
        var port = int.TryParse(config["Mail:Port"], out var p) ? p : 587;
        var from = config["Mail:From"] is { Length: > 0 } f ? f : user;
        var fromName = config["Mail:FromName"] is { Length: > 0 } n ? n : "도전!!! 성경말씀";

        try
        {
            var msg = new MimeMessage();
            msg.From.Add(new MailboxAddress(fromName, from));
            msg.To.Add(new MailboxAddress(mail.ToName, mail.To));
            msg.Subject = mail.Subject;
            msg.Body = new BodyBuilder { TextBody = mail.Text, HtmlBody = mail.Html }.ToMessageBody();

            using var smtp = new SmtpClient { Timeout = 15_000 };
            await smtp.ConnectAsync(host, port, SecureSocketOptions.StartTls, ct);
            await smtp.AuthenticateAsync(user, password, ct);
            await smtp.SendAsync(msg, ct);
            await smtp.DisconnectAsync(true, ct);
            return true;
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            log.LogWarning(e, "메일을 보내지 못했어요({Host}:{Port}).", host, port);   // 받는 주소는 기록하지 않는다
            return false;
        }
    }
}
