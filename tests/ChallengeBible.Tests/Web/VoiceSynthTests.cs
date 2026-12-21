using ChallengeBible.Web.Services;

namespace ChallengeBible.Tests.Web;

/// <summary>Typecast 호출 스펙(2026-12-19): 2000자 넘는 글은 문장 단위로 나누고, WAV 는 헤더 하나로 이어 붙인다.</summary>
public class VoiceSynthTests
{
    [Fact]
    public void 짧은_글은_한_덩어리() => Assert.Single(VoiceService.Split("안녕하세요. 반가워요."));

    [Fact]
    public void 긴_글은_문장_경계에서_2000자_이하로_나눈다()
    {
        var text = string.Join(" ", Enumerable.Range(0, 400).Select(i => $"이것은 {i}번째 문장입니다."));
        var chunks = VoiceService.Split(text);
        Assert.True(chunks.Count > 1);
        Assert.All(chunks, c => { Assert.True(c.Text.Length <= VoiceService.MaxText); Assert.EndsWith("다.", c.Text); });
        Assert.Equal(text, string.Join(" ", chunks.Select(c => c.Text)));
    }

    [Fact]
    public void 소수점은_문장_끝이_아니다() => Assert.Single(VoiceService.Split("값은 3.5 입니다"));

    private static byte[] Wav(byte[] pcm)
    {
        var ms = new MemoryStream(); var w = new BinaryWriter(ms);
        w.Write("RIFF"u8); w.Write((uint)(36 + pcm.Length)); w.Write("WAVE"u8); w.Write("fmt "u8); w.Write(16u);
        w.Write((ushort)1); w.Write((ushort)1); w.Write(44100u); w.Write(88200u); w.Write((ushort)2); w.Write((ushort)16);
        w.Write("data"u8); w.Write((uint)pcm.Length); w.Write(pcm); return ms.ToArray();
    }

    [Fact]
    public void WAV_이어_붙이기()
    {
        var m = VoiceService.MergeWav([Wav([1, 2, 3, 4]), Wav([5, 6])])!;
        Assert.Equal(44 + 6, m.Length);
        Assert.Equal(6u, BitConverter.ToUInt32(m, 40));
        Assert.Equal(new byte[] { 1, 2, 3, 4, 5, 6 }, m[44..]);
    }

    [Fact]
    public void 오류_응답에서_message_와_error_code_를_읽는다() =>
        Assert.Equal(("바쁨", "RATE"), VoiceService.ParseError("{\"message\":\"바쁨\",\"error_code\":\"RATE\"}"));
}
