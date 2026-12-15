import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { latinOnly, winAnsi, wrapText } from "./pdf-text";

export type VoucherDoc = {
  org: { name: string; tagline: string; phone: string; email: string };
  title: string; no: string; date: string; status: "Active" | "Cancelled";
  rows: [string, string][]; amount: number; preparedBy: string; generatedOn: string;
  signature?: string | null; stamp?: string | null;
  receivedLabel: string;
  lines?: { text: string; amount: number }[]; notes?: string; // e.g. "Received by", "Paid to"
};

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below1000 = (n: number): string => (n < 20 ? ONES[n] : n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? " " + ONES[n % 10] : ""}` : `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? " " + below1000(n % 100) : ""}`);

/** 125000 -> "One Lakh Twenty Five Thousand" (Pakistani grouping). */
export function amountInWords(amount: number): string {
  let n = Math.floor(Math.abs(amount));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  for (const [div, name] of [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"]] as const) {
    if (n >= div) { parts.push(`${below1000(Math.floor(n / div))} ${name}`); n %= div; }
  }
  if (n) parts.push(below1000(n));
  return parts.join(" ");
}

const INK = rgb(0.133, 0.133, 0.133), MUTED = rgb(0.416, 0.416, 0.416), LINE = rgb(0.867, 0.867, 0.867), WASH = rgb(0.969, 0.969, 0.969), RAUSCH = rgb(1, 0.22, 0.361), RED = rgb(0.75, 0.1, 0.1);
const W = 595.28, H = 841.89, M = 48;

/** One voucher on an A4 page, with signature and stamp like the other letters. */
export async function buildVoucherPdf(d: VoucherDoc): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(winAnsi(`${d.title} ${d.no}`)); pdf.setAuthor(winAnsi(d.org.name));
  const reg = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([W, H]);
  const t = (s: string, x: number, y: number, o: { size?: number; font?: typeof reg; color?: ReturnType<typeof rgb>; right?: boolean; center?: boolean } = {}) => {
    const size = o.size ?? 11, font = o.font ?? reg, str = winAnsi(s), w = font.widthOfTextAtSize(str, size);
    page.drawText(str, { x: o.right ? x - w : o.center ? x - w / 2 : x, y, size, font, color: o.color ?? INK });
  };

  page.drawRectangle({ x: 0, y: H - 8, width: W, height: 8, color: RAUSCH });
  t(d.org.name, M, H - 52, { size: 20, font: bold });
  t(d.org.tagline, M, H - 69, { size: 10, color: MUTED });
  t(d.title.toUpperCase(), W - M, H - 52, { size: 13, font: bold, color: RAUSCH, right: true });
  t(`No: ${d.no}`, W - M, H - 70, { size: 11, font: bold, right: true });
  t(`Date: ${d.date}`, W - M, H - 85, { size: 10, color: MUTED, right: true });
  page.drawLine({ start: { x: M, y: H - 100 }, end: { x: W - M, y: H - 100 }, thickness: 0.8, color: LINE });

  let y = H - 132;
  const rh = 30;
  d.rows.forEach(([k, v], i) => {
    const lines = wrapText(latinOnly(v) || "-", reg, 11, W - 2 * M - 190).slice(0, 3);
    const h = Math.max(rh, 14 + lines.length * 14);
    if (i % 2 === 0) page.drawRectangle({ x: M, y: y - h + 12, width: W - 2 * M, height: h, color: WASH });
    t(k, M + 12, y - 4, { size: 10, color: MUTED });
    lines.forEach((l, j) => t(l, M + 170, y - 4 - j * 14, { size: 11 }));
    y -= h;
  });

  if (d.lines && d.lines.length > 1) {
    y -= 6;
    t("LINES", M, y, { size: 9, color: MUTED }); y -= 16;
    for (const [i, l] of d.lines.slice(0, 12).entries()) {
      const ls = wrapText(latinOnly(l.text) || "-", reg, 10, W - 2 * M - 150).slice(0, 2);
      t(String(i + 1), M + 4, y, { size: 10, color: MUTED });
      ls.forEach((x, j) => t(x, M + 24, y - j * 12, { size: 10 }));
      t(`Rs. ${Math.round(l.amount).toLocaleString("en-US")}`, W - M - 4, y, { size: 10, right: true });
      y -= 12 * ls.length + 6;
    }
  }
  if (d.notes) { t(`Notes: ${d.notes}`, M, y - 4, { size: 9, color: MUTED }); y -= 14; }
  y -= 14;
  page.drawRectangle({ x: M, y: y - 52, width: W - 2 * M, height: 62, borderColor: INK, borderWidth: 1 });
  t("AMOUNT", M + 14, y - 8, { size: 9, color: MUTED });
  t(`Rs. ${Math.round(d.amount).toLocaleString("en-US")}/-`, M + 14, y - 30, { size: 20, font: bold });
  const words = `Rupees ${amountInWords(d.amount)} Only`;
  wrapText(words, reg, 10, 270).slice(0, 3).forEach((l, i) => t(l, W - M - 14, y - 14 - i * 13, { size: 10, right: true }));
  y -= 96;

  const embed = async (u?: string | null) => {
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(u ?? "");
    if (!m) return null;
    try { const b = Uint8Array.from(Buffer.from(m[2], "base64")); return m[1] === "png" ? await pdf.embedPng(b) : await pdf.embedJpg(b); } catch { return null; }
  };
  const [sig, stamp] = await Promise.all([embed(d.signature), embed(d.stamp)]);
  const sy = y - 60, col = (W - 2 * M) / 3;
  const slot = (i: number, label: string, sub?: string) => {
    const cx = M + col * i + col / 2;
    page.drawLine({ start: { x: cx - 62, y: sy }, end: { x: cx + 62, y: sy }, thickness: 0.8, color: MUTED });
    t(label, cx, sy - 14, { size: 10, font: bold, center: true });
    if (sub) t(sub, cx, sy - 27, { size: 9, color: MUTED, center: true });
  };
  slot(0, "Prepared by", latinOnly(d.preparedBy));
  slot(1, d.receivedLabel);
  slot(2, "Approved by", "President");
  const ax = M + col * 2 + col / 2;
  if (sig) { const k = Math.min(110 / sig.width, 40 / sig.height); page.drawImage(sig, { x: ax - (sig.width * k) / 2, y: sy + 3, width: sig.width * k, height: sig.height * k }); }
  if (stamp) page.drawImage(stamp, { x: ax + 20, y: sy - 8, width: 72, height: 72, opacity: 0.88, rotate: degrees(10) });

  if (d.status === "Cancelled") {
    page.drawText("CANCELLED", { x: 120, y: H / 2 - 60, size: 90, font: bold, color: RED, opacity: 0.18, rotate: degrees(30) });
  }
  page.drawLine({ start: { x: M, y: 70 }, end: { x: W - M, y: 70 }, thickness: 0.5, color: LINE });
  t(`Computer-generated voucher. Printed ${d.generatedOn}.`, M, 54, { size: 8.5, color: MUTED });
  t([d.org.phone, d.org.email].filter(Boolean).join("   |   "), M, 42, { size: 8.5, color: MUTED });
  return pdf.save();
}
