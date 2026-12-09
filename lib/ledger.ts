import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { winAnsi, wrapText } from "./pdf-text";
import { amountInWords } from "./words";

export type LedgerData = {
  org: { name: string; tagline: string; phone: string; email: string };
  member: { name: string; regNo: string; cnic: string; membership: string; status: string; validUpto: string };
  donations: { date: string; amount: number; method?: string; reference?: string }[];
  generatedOn: string;
  /** data URLs (PNG/JPEG). Both optional. */
  signature?: string | null;
  stamp?: string | null;
};

// Website palette: ink #222, muted #6a6a6a, hairline #ddd, soft surface #f7f7f7 and one Rausch accent #ff385c.
const RAUSCH = rgb(1, 0.22, 0.361);
const RAUSCH_WASH = rgb(1, 0.945, 0.953);
const INK = rgb(0.133, 0.133, 0.133);
const BODY = rgb(0.247, 0.247, 0.247);
const MUTED = rgb(0.416, 0.416, 0.416);
const LINE = rgb(0.867, 0.867, 0.867);
const WASH = rgb(0.969, 0.969, 0.969);
const WHITE = rgb(1, 1, 1);

const A4 = { w: 595.28, h: 841.89 };
const M = 40;
const W = A4.w - 2 * M;
const ROW = 22;
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const money = (n: number) => "Rs. " + num(n);

/** Privacy: show only the first and last part of a CNIC, e.g. 35201-*******-1. */
export function maskCnic(cnic: string): string {
  const raw = String(cnic ?? "").trim();
  if (!raw) return "-";
  const parts = raw.split("-");
  if (parts.length === 3) return `${parts[0]}-${"*".repeat(parts[1].length)}-${parts[2]}`;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 13) return `${digits.slice(0, 5)}-*******-${digits.slice(12)}`;
  return raw.length > 6 ? raw.slice(0, 5) + "*".repeat(raw.length - 6) + raw.slice(-1) : "*".repeat(raw.length);
}

/** dd-mm-yyyy -> sortable number (0 when the date cannot be read, so such rows stay in their original order). */
const dateKey = (s: string) => {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(s.trim());
  return m ? Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]) : 0;
};

/** A4 donation statement laid out like a bank statement: account holder, summary, dated transactions with a running total. */
export async function buildLedgerPdf(d: LedgerData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Donation statement - ${winAnsi(d.member.name)}`);
  pdf.setAuthor(winAnsi(d.org.name));
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pages: PDFPage[] = [];
  // Oldest first, so the running total reads like a bank statement.
  const rows = d.donations
    .map((x, idx) => ({ ...x, idx }))
    .sort((a, b) => dateKey(a.date) - dateKey(b.date) || b.idx - a.idx);
  const total = rows.reduce((s, x) => s + Number(x.amount || 0), 0);
  const first = rows[0]?.date ?? "-";
  const last = rows[rows.length - 1]?.date ?? "-";
  const cnic = maskCnic(d.member.cnic);

  type Opt = { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; align?: "right" | "center" };
  const text = (p: PDFPage, s: string, x: number, y: number, o: Opt = {}) => {
    const size = o.size ?? 10, font = o.font ?? regular, str = winAnsi(s);
    const w = font.widthOfTextAtSize(str, size);
    p.drawText(str, { x: o.align === "right" ? x - w : o.align === "center" ? x - w / 2 : x, y, size, font, color: o.color ?? INK });
  };
  const fit = (s: string, font: PDFFont, size: number, maxW: number) => {
    let str = winAnsi(s);
    if (font.widthOfTextAtSize(str, size) <= maxW) return str;
    while (str.length > 1 && font.widthOfTextAtSize(str + "...", size) > maxW) str = str.slice(0, -1);
    return str + "...";
  };
  /** Rounded rectangle (8-14px corners like the website); pdf-lib has no radius option so it is an SVG path. */
  const rrect = (p: PDFPage, x: number, yBottom: number, w: number, h: number, r: number, o: { color?: ReturnType<typeof rgb>; borderColor?: ReturnType<typeof rgb>; borderWidth?: number }) =>
    p.drawSvgPath(`M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`, { x, y: yBottom + h, ...o });

  const header = (p: PDFPage, firstPage: boolean) => {
    p.drawRectangle({ x: 0, y: A4.h - 90, width: A4.w, height: 4, color: RAUSCH });
    text(p, d.org.name, M, A4.h - 44, { size: 20, font: bold });
    text(p, d.org.tagline, M, A4.h - 62, { size: 10, color: MUTED });
    text(p, [d.org.phone, d.org.email].filter(Boolean).join("   |   "), M, A4.h - 77, { size: 8.5, color: MUTED });
    text(p, "DONATION STATEMENT", A4.w - M, A4.h - 44, { size: 12, font: bold, color: RAUSCH, align: "right" });
    text(p, firstPage ? `Statement date: ${d.generatedOn}` : `${d.member.name}  -  ${d.member.regNo}`, A4.w - M, A4.h - 62, { size: 9.5, color: MUTED, align: "right" });
  };

  // Column anchors (bank-statement style: date, description, reference, credit, running total)
  const X = { date: M + 12, desc: M + 92, ref: M + 232, credit: M + 408, run: M + W - 12 };
  const tableHead = (p: PDFPage, y: number) => {
    rrect(p, M, y - 8, W, ROW + 2, 8, { color: WASH });
    const h = { size: 8, font: bold, color: MUTED } as const;
    text(p, "DATE", X.date, y, h);
    text(p, "DESCRIPTION", X.desc, y, h);
    text(p, "REFERENCE", X.ref, y, h);
    text(p, "CREDIT (Rs.)", X.credit, y, { ...h, align: "right" });
    text(p, "TOTAL (Rs.)", X.run, y, { ...h, align: "right" });
  };

  let page = pdf.addPage([A4.w, A4.h]);
  pages.push(page);
  header(page, true);

  // Title
  let y = A4.h - 122;
  text(page, "Statement of Donations", M, y, { size: 18, font: bold });
  text(page, rows.length ? `Period: ${first}  to  ${last}` : "No donations recorded yet", M, y - 17, { size: 10, color: MUTED });

  // Account holder + summary boxes
  const boxTop = y - 36, boxH = 112, leftW = 290, gap = 12, rightW = W - leftW - gap;
  rrect(page, M, boxTop - boxH, leftW, boxH, 12, { color: WHITE, borderColor: LINE, borderWidth: 1 });
  rrect(page, M + leftW + gap, boxTop - boxH, rightW, boxH, 12, { color: WASH });

  const lx = M + 16;
  text(page, "ACCOUNT HOLDER", lx, boxTop - 20, { size: 8, font: bold, color: RAUSCH });
  text(page, fit(d.member.name, bold, 13, leftW - 32), lx, boxTop - 40, { size: 13, font: bold });
  const pair = (label: string, value: string, x: number, yy: number, maxW: number) => {
    text(page, label.toUpperCase(), x, yy, { size: 7.5, font: bold, color: MUTED });
    text(page, fit(value || "-", bold, 10, maxW), x, yy - 12, { size: 10, font: bold });
  };
  pair("Registration no.", d.member.regNo, lx, boxTop - 62, 120);
  pair("CNIC", cnic, lx + 140, boxTop - 62, 120);
  pair("Membership", d.member.membership, lx, boxTop - 90, 120);
  pair("Status / valid up to", `${d.member.status}${d.member.validUpto ? "  -  " + d.member.validUpto : ""}`, lx + 140, boxTop - 90, 130);

  const rx = M + leftW + gap + 16, rEnd = M + W - 16;
  text(page, "SUMMARY", rx, boxTop - 20, { size: 8, font: bold, color: RAUSCH });
  const line = (label: string, value: string, yy: number) => {
    text(page, label, rx, yy, { size: 9.5, color: MUTED });
    text(page, value, rEnd, yy, { size: 9.5, font: bold, align: "right" });
  };
  line("Number of donations", String(rows.length), boxTop - 40);
  line("First donation", first, boxTop - 56);
  line("Latest donation", last, boxTop - 72);
  page.drawLine({ start: { x: rx, y: boxTop - 82 }, end: { x: rEnd, y: boxTop - 82 }, thickness: 0.6, color: LINE });
  text(page, "Total donated", rx, boxTop - 100, { size: 10, font: bold });
  text(page, money(total), rEnd, boxTop - 101, { size: 14, font: bold, color: RAUSCH, align: "right" });

  // Transactions
  y = boxTop - boxH - 30;
  text(page, "Transactions", M, y, { size: 12, font: bold });
  y -= 24;

  const FIRST_CAP = Math.floor((y - 200) / ROW);        // leave room at the bottom of page 1 for the total on short lists
  const NEXT_CAP = Math.floor((A4.h - 2 * M - 70) / ROW);
  let i = 0;
  let rowsOnPage = 0;
  let cap = FIRST_CAP;
  let running = 0;
  tableHead(page, y);
  y -= ROW + 4;

  if (rows.length === 0) {
    text(page, "No donations have been recorded yet.", X.date, y, { color: MUTED });
    y -= ROW;
  }

  for (const don of rows) {
    if (rowsOnPage >= cap) {
      page = pdf.addPage([A4.w, A4.h]);
      pages.push(page);
      header(page, false);
      y = A4.h - 124;
      cap = NEXT_CAP;
      rowsOnPage = 0;
      tableHead(page, y);
      y -= ROW + 4;
    }
    i++;
    running += Number(don.amount || 0);
    page.drawLine({ start: { x: M, y: y - 7 }, end: { x: M + W, y: y - 7 }, thickness: 0.5, color: LINE });
    text(page, don.date, X.date, y, { size: 9.5 });
    text(page, fit(don.method || "Donation", regular, 9.5, X.ref - X.desc - 10), X.desc, y, { size: 9.5, color: BODY });
    text(page, fit(don.reference || "-", regular, 9, X.credit - X.ref - 70), X.ref, y, { size: 9, color: MUTED });
    text(page, num(don.amount), X.credit, y, { size: 9.5, font: bold, align: "right" });
    text(page, num(running), X.run, y, { size: 9.5, color: BODY, align: "right" });
    y -= ROW;
    rowsOnPage++;
  }

  // Closing block: keep it together, move to a new page if it would not fit.
  if (y < M + 190) {
    page = pdf.addPage([A4.w, A4.h]);
    pages.push(page);
    header(page, false);
    y = A4.h - 124;
  }
  y -= 4;
  rrect(page, M, y - 12, W, 34, 10, { color: RAUSCH_WASH });
  text(page, "CLOSING TOTAL", X.date, y, { size: 10, font: bold });
  text(page, `${rows.length} donation${rows.length === 1 ? "" : "s"}`, X.ref, y, { size: 9.5, color: MUTED });
  text(page, money(total), X.run, y, { size: 14, font: bold, color: RAUSCH, align: "right" });
  y -= 40;

  text(page, "AMOUNT IN WORDS", M, y, { size: 8, font: bold, color: MUTED });
  y -= 15;
  for (const l of wrapText(`Rupees ${amountInWords(total)} only`, regular, 10.5, W)) { text(page, l, M, y, { size: 10.5 }); y -= 15; }

  // Signature + stamp + note
  const sy = Math.max(M + 70, y - 90);
  const embedUrl = async (u?: string | null) => {
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(u ?? "");
    if (!m) return null;
    try { const b = Uint8Array.from(Buffer.from(m[2], "base64")); return m[1] === "png" ? await pdf.embedPng(b) : await pdf.embedJpg(b); } catch { return null; }
  };
  const [sigImg, stampImg] = await Promise.all([embedUrl(d.signature), embedUrl(d.stamp)]);
  if (sigImg) {
    const k = Math.min(150 / sigImg.width, 46 / sigImg.height);
    page.drawImage(sigImg, { x: A4.w - M - 95 - (sigImg.width * k) / 2, y: sy + 3, width: sigImg.width * k, height: sigImg.height * k });
  }
  if (stampImg) page.drawImage(stampImg, { x: A4.w - M - 208, y: sy - 6, width: 80, height: 80, opacity: 0.88, rotate: degrees(10) });
  page.drawLine({ start: { x: A4.w - M - 190, y: sy }, end: { x: A4.w - M, y: sy }, thickness: 0.8, color: MUTED });
  text(page, "AUTHORIZED SIGNATURE", A4.w - M - 95, sy - 14, { size: 8.5, font: bold, color: MUTED, align: "center" });
  text(page, `Thank you for supporting ${d.org.name}.`, M, sy - 14, { size: 9.5, color: MUTED });

  // Footer on every page
  const n = pages.length;
  pages.forEach((p, idx) => {
    p.drawLine({ start: { x: M, y: M + 14 }, end: { x: A4.w - M, y: M + 14 }, thickness: 0.6, color: LINE });
    text(p, `Generated on ${d.generatedOn}. This is a computer-generated statement of the records held by ${d.org.name}. CNIC is partly hidden for your privacy.`, M, M, { size: 7.5, color: MUTED });
    text(p, `Page ${idx + 1} of ${n}`, A4.w - M, M - 11, { size: 8, color: MUTED, align: "right" });
  });

  return pdf.save();
}
