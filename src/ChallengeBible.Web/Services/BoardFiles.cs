using System.Buffers.Binary;
using System.IO.Compression;
using System.Text;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 첨부파일 검사(ADR 0179): 허용한 확장자만, 파일 내용이 그 확장자와 맞을 때만 받는다.
/// 사진은 촬영 위치 등 덧붙은 정보(EXIF · XMP · 숨은 두 번째 사진)를 지운다. 방향만 남긴다.
/// </summary>
public static class BoardFiles
{
    public const string Accept = ".jpg,.jpeg,.png,.pdf,.hwp,.hwpx,.docx,.xlsx,.pptx,.txt";

    /// <summary>받을 수 있으면 (확장자, 종류, 저장할 내용), 아니면 null.</summary>
    public static (string Ext, string Type, byte[] Bytes)? Check(string fileName, byte[] b)
    {
        switch (Path.GetExtension(fileName).ToLowerInvariant())
        {
            case ".jpg" or ".jpeg": return CleanJpeg(b) is { } j ? ("jpg", "image/jpeg", j) : null;
            case ".png": return CleanPng(b) is { } p ? ("png", "image/png", p) : null;
            case ".pdf": return b.AsSpan().StartsWith("%PDF-"u8) ? ("pdf", "application/pdf", b) : null;
            case ".hwp": return b.AsSpan().StartsWith(Ole) ? ("hwp", "application/x-hwp", b) : null;
            case ".hwpx": return HasEntry(b, "Contents/") ? ("hwpx", "application/hwp+zip", b) : null;
            case ".docx": return HasEntry(b, "word/") ? ("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", b) : null;
            case ".xlsx": return HasEntry(b, "xl/") ? ("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", b) : null;
            case ".pptx": return HasEntry(b, "ppt/") ? ("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation", b) : null;
            case ".txt": return b.Contains((byte)0) ? null : ("txt", "text/plain", b);
            default: return null;
        }
    }

    private static ReadOnlySpan<byte> Ole => [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1];
    private static ReadOnlySpan<byte> PngSig => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    /// <summary>ZIP 으로 된 문서: 그 문서의 폴더가 있고 매크로(vbaProject.bin)가 없을 때만.</summary>
    private static bool HasEntry(byte[] b, string folder)
    {
        if (!b.AsSpan().StartsWith("PK\u0003\u0004"u8)) return false;
        try
        {
            using var zip = new ZipArchive(new MemoryStream(b, writable: false), ZipArchiveMode.Read);
            return zip.Entries.Any(e => e.FullName.StartsWith(folder, StringComparison.Ordinal))
                && !zip.Entries.Any(e => e.FullName.EndsWith("vbaProject.bin", StringComparison.OrdinalIgnoreCase));
        }
        catch (InvalidDataException) { return false; }
    }

    /// <summary>JPEG 를 조각별로 읽어 그림에 필요한 것만 다시 쓴다. 읽을 수 없으면 null.</summary>
    public static byte[]? CleanJpeg(byte[] b)
    {
        if (b.Length < 4 || b[0] != 0xFF || b[1] != 0xD8) return null;
        using var o = new MemoryStream(b.Length);
        var orientation = 0;
        var frame = false;
        using var body = new MemoryStream(b.Length);
        var i = 2;
        while (i + 1 < b.Length)
        {
            if (b[i] != 0xFF) return null;
            while (i + 1 < b.Length && b[i + 1] == 0xFF) i++;   // 채움 바이트
            if (i + 1 >= b.Length) break;
            var m = b[i + 1];
            if (m == 0xD9) break;   // 그림 끝: 뒤에 붙은 것(두 번째 사진 · 동영상)은 버린다
            if (i + 4 > b.Length) return null;
            var len = BinaryPrimitives.ReadUInt16BigEndian(b.AsSpan(i + 2));
            if (len < 2 || i + 2 + len > b.Length) return null;
            var seg = b.AsSpan(i, len + 2);
            var data = seg[4..];
            var keep = m switch
            {
                0xE0 or 0xEE => true,                                   // JFIF · Adobe(색 방식)
                0xE2 => data.StartsWith("ICC_PROFILE\0"u8),            // 색 정보만(MPF 등은 버림)
                >= 0xE1 and <= 0xEF or 0xFE => false,                   // EXIF · XMP · IPTC · 메모
                _ => true,
            };
            if (m == 0xE1 && orientation == 0) orientation = Orientation(data);
            if (m is >= 0xC0 and <= 0xCF and not (0xC4 or 0xC8 or 0xCC)) frame = true;
            if (keep) body.Write(seg);
            i += len + 2;
            if (m != 0xDA) continue;
            var start = i;   // 그림 자료: 다음 표시(FF 00 · FFD0~D7 은 자료)까지
            while (i + 1 < b.Length && !(b[i] == 0xFF && b[i + 1] != 0 && b[i + 1] is not (>= 0xD0 and <= 0xD7) && b[i + 1] != 0xFF)) i++;
            if (i + 1 >= b.Length) i = b.Length;   // 끝 표시가 없는 사진
            body.Write(b, start, i - start);
        }
        if (!frame) return null;
        o.Write([0xFF, 0xD8]);
        if (orientation is > 1 and <= 8)
            o.Write([0xFF, 0xE1, 0, 34, (byte)'E', (byte)'x', (byte)'i', (byte)'f', 0, 0, (byte)'M', (byte)'M', 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, (byte)orientation, 0, 0, 0, 0, 0, 0]);
        body.WriteTo(o);
        o.Write([0xFF, 0xD9]);
        return o.ToArray();
    }

    private static int Orientation(ReadOnlySpan<byte> d)
    {
        if (!d.StartsWith("Exif\0\0"u8) || d.Length < 14) return 0;
        var t = d[6..];
        var little = t[0] == 'I';
        int U16(ReadOnlySpan<byte> s) => little ? BinaryPrimitives.ReadUInt16LittleEndian(s) : BinaryPrimitives.ReadUInt16BigEndian(s);
        var ifd = little ? BinaryPrimitives.ReadUInt32LittleEndian(t[4..]) : BinaryPrimitives.ReadUInt32BigEndian(t[4..]);
        if (ifd > t.Length - 2) return 0;
        var at = (int)ifd;
        var n = U16(t[at..]);
        for (var k = 0; k < n && at + 14 + k * 12 <= t.Length; k++)
            if (U16(t[(at + 2 + k * 12)..]) == 0x0112) return U16(t[(at + 10 + k * 12)..]);
        return 0;
    }

    /// <summary>PNG: 글 · 시각 · EXIF 조각과 끝 뒤에 붙은 것을 버린다. 읽을 수 없으면 null.</summary>
    public static byte[]? CleanPng(byte[] b)
    {
        if (!b.AsSpan().StartsWith(PngSig)) return null;
        using var o = new MemoryStream(b.Length);
        o.Write(PngSig);
        var i = 8;
        while (i + 12 <= b.Length)
        {
            var len = BinaryPrimitives.ReadUInt32BigEndian(b.AsSpan(i));
            if (len > b.Length - i - 12) return null;
            var type = Encoding.ASCII.GetString(b, i + 4, 4);
            if (i == 8 && type != "IHDR") return null;
            if (type is not ("eXIf" or "tEXt" or "iTXt" or "zTXt" or "tIME")) o.Write(b, i, (int)len + 12);
            i += (int)len + 12;
            if (type == "IEND") return o.ToArray();
        }
        return null;
    }
}
