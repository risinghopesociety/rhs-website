import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { winAnsi, wrapText } from "./pdf-text";
import { amountInWords } from "./words";

export type LedgerData = {
  org: { name: string; tagline: string; phone: string; email: string };
  member: { name: string; regNo: string; cnic: string; membership: string; status: string; validUpto: string };
  donations: { date: string; amount: number; method?: string; reference?: string }[];
  generatedOn: string;
};

const NAVY = rgb(0.055, 0.137, 0.278);
const GOLD = rgb(0.914, 0.635, 0.106);
const INK = rgb(0.09, 0.09, 0.09);
const MUTED = rgb(0.38, 0.4, 0.45);
const LINE = rgb(0.82, 0.84, 0.88);
const WASH = rgb(0.94, 0.96, 0.98);

const A4 = { w: 595.28, h: 841.89 };
const M = 40;
const ROW = 22;
const money = (n: number) => "Rs. " + Math.round(n).toLocaleString("en-US");

/** A4 donation statement. Clean text (searchable, tiny file), paginated, prints well in colour and black and white. */
export async function buildLedgerPdf(d: LedgerData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Donation ledger - ${winAnsi(d.member.name)}`);
  pdf.setAuthor(winAnsi(d.org.name));
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);

  const pages: PDFPage[] = [];
  const total = d.donations.reduce((s, x) => s + Number(x.amount || 0), 0);

  const text = (p: PDFPage, s: string, x: number, y: number, o: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; align?: "right" | "center" } = {}) => {
    const size = o.size ?? 10, font = o.font ?? regular, str = winAnsi(s);
    const w = font.widthOfTextAtSize(str, size);
    p.drawText(str, { x: o.align === "right" ? x - w : o.align === "center" ? x - w / 2 : x, y, size, font, color: o.color ?? INK });
  };

  const header = (p: PDFPage) => {
    p.drawRectangle({ x: 0, y: A4.h - 86, width: A4.w, height: 86, color: NAVY });
    p.drawRectangle({ x: 0, y: A4.h - 90, width: A4.w, height: 4, color: GOLD });
    text(p, d.org.name, M, A4.h - 44, { size: 22, font: serif, color: rgb(1, 1, 1) });
    text(p, d.org.tagline, M, A4.h - 64, { size: 10, color: rgb(0.95, 0.85, 0.6) });
    text(p, "DONATION LEDGER", A4.w - M, A4.h - 44, { size: 13, font: bold, color: rgb(1, 1, 1), align: "right" });
    text(p, "Statement of charity", A4.w - M, A4.h - 62, { size: 10, color: rgb(0.8, 0.85, 0.95), align: "right" });
  };

  const tableHead = (p: PDFPage, y: number) => {
    p.drawRectangle({ x: M, y: y - 6, width: A4.w - 2 * M, height: ROW, color: WASH });
    text(p, "#", M + 8, y, { size: 9, font: bold, color: MUTED });
    text(p, "DATE", M + 40, y, { size: 9, font: bold, color: MUTED });
    text(p, "METHOD / REFERENCE", M + 130, y, { size: 9, font: bold, color: MUTED });
    text(p, "AMOUNT", A4.w - M - 8, y, { size: 9, font: bold, color: MUTED, align: "right" });
  };

  let page = pdf.addPage([A4.w, A4.h]);
  pages.push(page);
  header(page);

  // Member box
  let y = A4.h - 130;
  page.drawRectangle({ x: M, y: y - 92, width: A4.w - 2 * M, height: 100, borderColor: LINE, borderWidth: 1, color: rgb(1, 1, 1) });
  const cell = (label: string, value: string, x: number, yy: number) => {
    text(page, label.toUpperCase(), x, yy, { size: 8, font: bold, color: MUTED });
    text(page, value || "-", x, yy - 15, { size: 11.5, font: bold });
  };
  cell("Member name", d.member.name, M + 16, y - 6);
  cell("Registration no.", d.member.regNo, M + 300, y - 6);
  cell("CNIC", d.member.cnic, M + 16, y - 50);
  cell("Membership", d.member.membership, M + 190, y - 50);
  cell("Status / valid up to", `${d.member.status}${d.member.validUpto ? "  -  " + d.member.validUpto : ""}`, M + 340, y - 50);

  y -= 130;
  text(page, "Donations", M, y + 4, { size: 14, font: serif, color: NAVY });
  y -= 24;

  const FIRST_CAP = Math.floor((y - 200) / ROW);        // leave room at the bottom of page 1 for the total on short lists
  const NEXT_CAP = Math.floor((A4.h - 2 * M - 40) / ROW);
  let i = 0;
  let rowsOnPage = 0;
  let cap = FIRST_CAP;
  tableHead(page, y);
  y -= ROW + 4;

  if (d.donations.length === 0) {
    text(page, "No donations have been recorded yet.", M + 8, y, { color: MUTED });
    y -= ROW;
  }

  for (const don of d.donations) {
    if (rowsOnPage >= cap) {
      page = pdf.addPage([A4.w, A4.h]);
      pages.push(page);
      y = A4.h - M - 10;
      cap = NEXT_CAP;
      rowsOnPage = 0;
      tableHead(page, y);
      y -= ROW + 4;
    }
    i++;
    if (i % 2 === 0) page.drawRectangle({ x: M, y: y - 6, width: A4.w - 2 * M, height: ROW, color: rgb(0.975, 0.98, 0.99) });
    text(page, String(i), M + 8, y, { size: 10, color: MUTED });
    text(page, don.date, M + 40, y, { size: 10 });
    text(page, [don.method, don.reference].filter(Boolean).join("  -  ") || "-", M + 130, y, { size: 10, color: INK });
    text(page, money(don.amount), A4.w - M - 8, y, { size: 10.5, font: bold, align: "right" });
    y -= ROW;
    rowsOnPage++;
  }

  // Total block: keep it together, move to a new page if it would not fit.
  if (y < M + 150) {
    page = pdf.addPage([A4.w, A4.h]);
    pages.push(page);
    y = A4.h - M - 10;
  }
  page.drawLine({ start: { x: M, y: y + 12 }, end: { x: A4.w - M, y: y + 12 }, thickness: 1.2, color: NAVY });
  y -= 14;
  text(page, "TOTAL DONATED", M + 8, y, { size: 11, font: bold, color: NAVY });
  text(page, money(total), A4.w - M - 8, y, { size: 14, font: bold, color: NAVY, align: "right" });
  y -= 22;
  const words = wrapText(`Rupees ${amountInWords(total)} only`, regular, 10.5, A4.w - 2 * M - 16);
  for (const l of words) { text(page, l, M + 8, y, { size: 10.5, color: INK }); y -= 15; }
  y -= 22;
  text(page, `Number of donations: ${d.donations.length}`, M + 8, y, { size: 10, color: MUTED });

  // Signature + note
  const sy = Math.max(M + 70, y - 70);
  page.drawLine({ start: { x: A4.w - M - 190, y: sy }, end: { x: A4.w - M, y: sy }, thickness: 0.8, color: MUTED });
  text(page, "AUTHORIZED SIGNATURE", A4.w - M - 95, sy - 14, { size: 8.5, font: bold, color: MUTED, align: "center" });

  // Footer on every page
  const n = pages.length;
  pages.forEach((p, idx) => {
    p.drawLine({ start: { x: M, y: M + 14 }, end: { x: A4.w - M, y: M + 14 }, thickness: 0.6, color: LINE });
    text(p, `Generated on ${d.generatedOn}. This is a computer-generated statement of the records held by ${d.org.name}.`, M, M, { size: 8, color: MUTED });
    text(p, [d.org.phone, d.org.email].filter(Boolean).join("  |  "), M, M - 11, { size: 8, color: MUTED });
    text(p, `Page ${idx + 1} of ${n}`, A4.w - M, M, { size: 8, color: MUTED, align: "right" });
  });

  return pdf.save();
}
