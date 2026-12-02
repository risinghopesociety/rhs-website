import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { winAnsi } from "./pdf-text";

const MM = 72 / 25.4;

/** A4 print sheet: front and back at real ID-1 size (85.6 x 53.98 mm, same as a CNIC), side by side, with cut guides. */
export async function buildCardSheetPdf(opts: { orgName: string; regNo: string; front: Uint8Array; back: Uint8Array; frontIsPng?: boolean }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Membership card - ${winAnsi(opts.regNo)}`);
  const page = pdf.addPage([210 * MM, 297 * MM]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const embed = (b: Uint8Array) => (opts.frontIsPng ? pdf.embedPng(b) : pdf.embedJpg(b));
  const [front, back] = await Promise.all([embed(opts.front), embed(opts.back)]);

  const CW = 85.6 * MM, CH = 53.98 * MM, gap = 8 * MM;
  const x1 = (210 * MM - (CW * 2 + gap)) / 2;
  const y = 297 * MM - 52 * MM - CH;
  const center = (s: string, yy: number, size: number, font = regular, color = rgb(0.35, 0.37, 0.4)) => {
    const str = winAnsi(s);
    page.drawText(str, { x: 105 * MM - font.widthOfTextAtSize(str, size) / 2, y: yy, size, font, color });
  };
  center(opts.orgName, 297 * MM - 24 * MM, 18, bold, rgb(0.09, 0.09, 0.09));
  center(`MEMBERSHIP SMART CARD  -  ${opts.regNo}`, 297 * MM - 31 * MM, 10);
  page.drawText("FRONT", { x: x1, y: y + CH + 4 * MM, size: 9, font: regular, color: rgb(0.35, 0.37, 0.4) });
  page.drawText("BACK", { x: x1 + CW + gap, y: y + CH + 4 * MM, size: 9, font: regular, color: rgb(0.35, 0.37, 0.4) });
  page.drawImage(front, { x: x1, y, width: CW, height: CH });
  page.drawImage(back, { x: x1 + CW + gap, y, width: CW, height: CH });
  for (const x of [x1, x1 + CW + gap]) {
    page.drawRectangle({ x: x - 1.5 * MM, y: y - 1.5 * MM, width: CW + 3 * MM, height: CH + 3 * MM, borderColor: rgb(0.72, 0.74, 0.78), borderWidth: 0.6, borderDashArray: [3, 3] });
  }
  center("Print at 100% (actual size). Card size 85.6 x 54 mm, the same as a CNIC or driving licence.", y - 12 * MM, 9);
  center("Cut along the dashed line. For a stronger card, print on thick paper or ask a print shop to laminate it.", y - 17 * MM, 8.5);
  return pdf.save();
}
