using ClosedXML.Excel;

namespace ChallengeBible.Web.Services;

public sealed record VoiceSheetRow(string Name, string Text);
public sealed record VoiceSheetResult(List<VoiceSheetRow> Rows, int Total, string? Error, string? Note, string? Acts = null);

/// <summary>
/// 음성 만들기 입력 엑셀(2026-12-07 사용자): 템플릿(파일명 · 대사) 받기, 올린 엑셀을 줄 목록으로 읽기.
/// 파일명은 확장자 없이 적고, 최대 줄 수(VoiceService.MaxBatch, 50)까지만 채운다. 회색 예) 줄 · 빈 줄은 건너뛴다.
/// </summary>
public static class VoiceSheet
{
    public const string Sheet = "음성", NameCol = "파일명", TextCol = "대사";
    public const long MaxBytes = 1_000_000;
    private const int ScanRows = 200;

    public static byte[] Template()
    {
        using var wb = new XLWorkbook();
        var ws = wb.AddWorksheet(Sheet);
        string[] cols = [NameCol, TextCol];
        for (var i = 0; i < cols.Length; i++)
        {
            var c = ws.Cell(1, i + 1);
            c.Value = cols[i];
            c.Style.Font.Bold = true;
            c.Style.Font.FontColor = XLColor.White;
            c.Style.Fill.BackgroundColor = XLColor.FromHtml("#2B59C3");
            c.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
        }
        ws.Column(1).Width = 22; ws.Column(2).Width = 70;
        string[][] ex = [["예) day01", "예) 오늘도 말씀 한 구절, 함께 읽어 볼까요?"], ["예) day02", "예) 하나님은 사랑이십니다."]];
        for (var r = 0; r < ex.Length; r++)
            for (var i = 0; i < 2; i++) { var c = ws.Cell(2 + r, i + 1); c.Value = ex[r][i]; c.Style.Font.FontColor = XLColor.FromHtml("#9AA1AB"); }
        ws.Cell(5, 1).Value = $"※ 파일명은 확장자(.mp3 · .wav) 없이, 대사는 한 줄로 적어요. 한 번에 최대 {VoiceService.MaxBatch}개. 회색 예) 줄은 지우거나 그대로 둬도 돼요(건너뜀).";
        ws.Cell(5, 1).Style.Font.FontColor = XLColor.FromHtml("#5B6470");
        ws.Cell(5, 1).Style.Font.FontSize = 10;
        ws.SheetView.FreezeRows(1);
        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return ms.ToArray();
    }

    private static readonly System.Text.RegularExpressions.Regex ActRx = new(@"(?<![0-9])([1-4](?:\s*[,·+~]\s*[1-4])*)\s*막(?![대내아])", System.Text.RegularExpressions.RegexOptions.Compiled);

    /// <summary>「1막 ~ 4막」 찾기(압축 파일 이름용, 2026-12-22 사용자). 번호 순으로 한 번씩, 여럿이면 + 로 잇는다. 없으면 null. 풀어 쓴 한글(맥 파일 이름)도 읽는다.</summary>
    private static string? FindActs(IEnumerable<string> texts)
    {
        var found = new SortedSet<string>(StringComparer.Ordinal);
        foreach (var t in texts)
            foreach (System.Text.RegularExpressions.Match m in ActRx.Matches(t.Normalize(System.Text.NormalizationForm.FormC)))
                {
                var list = m.Groups[1].Value.Where(c => c is >= '1' and <= '4' or '~').ToArray();   // 1,2막 · 1~4막처럼 「막」을 한 번만 쓴 것
                for (var i = 0; i < list.Length; i++)
                    if (list[i] == '~') { for (var n = list[i - 1]; n <= list[i + 1]; n++) found.Add(n + "막"); }
                    else found.Add(list[i] + "막");
            }
        return found.Count == 0 ? null : string.Join("+", found);
    }

    /// <summary>모든 칸에서 막 찾기. 계산 못 하는 수식 칸이 있어도 업로드는 실패시키지 않는다(막 없이).</summary>
    private static string? CellActs(XLWorkbook wb)
    {
        try { return FindActs(wb.Worksheets.SelectMany(w => w.CellsUsed()).Select(c => c.GetFormattedString())); }
        catch (Exception) { return null; }
    }

    public static VoiceSheetResult Read(string fileName, Stream file)
    {
        static VoiceSheetResult Fail(string e) => new([], 0, e, null);
        if (!string.Equals(Path.GetExtension(fileName), ".xlsx", StringComparison.OrdinalIgnoreCase)) return Fail("엑셀 파일(.xlsx)만 올릴 수 있어요.");
        XLWorkbook wb;
        try { wb = new XLWorkbook(file); } catch (Exception) { return Fail("엑셀 파일을 읽을 수 없어요. 템플릿으로 다시 만들어 주세요."); }
        using (wb)
        {
            var ws = wb.TryGetWorksheet(Sheet, out var s) ? s : wb.Worksheets.FirstOrDefault();
            if (ws is null) return Fail("엑셀에 내용이 없어요.");
            int hr = 0, nc = 0, tc = 0;
            for (var r = 1; r <= 5 && hr == 0; r++)
            {
                int n = 0, t = 0;
                foreach (var c in ws.Row(r).CellsUsed()) { var v = c.GetFormattedString().Trim(); if (v == NameCol) n = c.Address.ColumnNumber; else if (v == TextCol) t = c.Address.ColumnNumber; }
                if (n > 0 && t > 0) (hr, nc, tc) = (r, n, t);
            }
            if (hr == 0) return Fail($"머리 줄에 \"{NameCol}\"과 \"{TextCol}\" 칸이 있어야 해요. 템플릿을 받아 채워 주세요.");
            var rows = new List<VoiceSheetRow>();
            var last = Math.Min(ws.LastRowUsed()?.RowNumber() ?? hr, hr + ScanRows);
            var total = 0; var cut = false;
            for (var r = hr + 1; r <= last; r++)
            {
                var name = ws.Cell(r, nc).GetFormattedString().Trim();
                var text = ws.Cell(r, tc).GetFormattedString().Replace("\r\n", " ").Replace('\n', ' ').Trim();
                if (name.Length == 0 && text.Length == 0) continue;
                if (name.StartsWith("예)", StringComparison.Ordinal) || name.StartsWith("※", StringComparison.Ordinal)) continue;
                foreach (var e in VoiceService.Formats) if (name.EndsWith("." + e, StringComparison.OrdinalIgnoreCase)) { name = name[..^(e.Length + 1)].Trim(); break; }
                if (text.Length > VoiceService.MaxText) { text = text[..VoiceService.MaxText]; cut = true; }
                total++;
                if (rows.Count < VoiceService.MaxBatch) rows.Add(new(name, text));
            }
            if (total == 0) return Fail("읽을 줄이 없어요. 파일명과 대사를 채워 주세요.");
            var notes = new List<string>();
            if (total > rows.Count) notes.Add($"{total}줄 중 앞의 {rows.Count}줄만 넣었어요(한 번에 최대 {VoiceService.MaxBatch}개).");
            if (cut) notes.Add($"{VoiceService.MaxText}자를 넘는 대사는 잘랐어요.");
            return new(rows, total, null, notes.Count == 0 ? null : string.Join(" ", notes),
                FindActs([Path.GetFileNameWithoutExtension(fileName)]) ?? CellActs(wb));
        }
    }
}
