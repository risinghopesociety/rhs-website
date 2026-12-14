import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { latinOnly, winAnsi, wrapText } from "./pdf-text";

export type ThankLetter = {
  org: { name: string; tagline: string; phone: string; email: string };
  member: { name: string; cnic: string };
  amount: number; method: string; date: string; validUpto: string; ref: string; generatedOn: string;
  signature?: string | null; stamp?: string | null;
};

const RAUSCH = rgb(1, 0.22, 0.361), INK = rgb(0.133, 0.133, 0.133), BODY = rgb(0.247, 0.247, 0.247), MUTED = rgb(0.416, 0.416, 0.416);
const LINE = rgb(0.867, 0.867, 0.867), WASH = rgb(0.969, 0.969, 0.969);
const W = 595.28, H = 841.89, M = 56;

/** The thank-you letter for one charity received (A4, one page), like the old website's "Thank You Letter". */
export async function buildThankLetterPdf(d: ThankLetter): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(winAnsi(`Thank you letter - ${d.ref}`));
  pdf.setAuthor(winAnsi(d.org.name));
  const reg = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([W, H]);
  const t = (s: string, x: number, y: number, o: { size?: number; font?: typeof reg; color?: ReturnType<typeof rgb>; right?: boolean } = {}) => {
    const size = o.size ?? 11, font = o.font ?? reg, str = winAnsi(s), w = font.widthOfTextAtSize(str, size);
    page.drawText(str, { x: o.right ? x - w : x, y, size, font, color: o.color ?? INK });
  };

  page.drawRectangle({ x: 0, y: H - 8, width: W, height: 8, color: RAUSCH });
  t(d.org.name, M, H - 56, { size: 22, font: bold });
  t(d.org.tagline, M, H - 74, { size: 10.5, color: MUTED });
  t("THANK YOU LETTER", W - M, H - 56, { size: 12, font: bold, color: RAUSCH, right: true });
  t(`Date: ${d.generatedOn}`, W - M, H - 74, { size: 10, color: MUTED, right: true });
  t(`Ref: ${d.ref}`, W - M, H - 88, { size: 10, color: MUTED, right: true });
  page.drawLine({ start: { x: M, y: H - 104 }, end: { x: W - M, y: H - 104 }, thickness: 0.8, color: LINE });

  const name = latinOnly(d.member.name) || "Member";
  let y = H - 150;
  t("Dear", M, y); t(name, M + 30, y, { font: bold }); t(",", M + 30 + bold.widthOfTextAtSize(winAnsi(name), 11), y); y -= 26;
  const para = `Assalam-u-Alaikum! We acknowledge receipt of your generous charity contribution to ${d.org.name}. Your kind support helps us serve the community.`;
  for (const line of wrapText(para, reg, 11, W - 2 * M)) { t(line, M, y, { color: BODY }); y -= 17; }
  y -= 12;

  const rows: [string, string][] = [
    ["Member name", name], ["CNIC", d.member.cnic], ["Payment method", d.method || "-"],
    ["Amount", `Rs. ${Math.round(d.amount).toLocaleString("en-US")}`], ["Date", d.date], ["Membership valid up to", d.validUpto || "-"],
  ];
  const rh = 30;
  rows.forEach(([k, v], i) => {
    const top = y - i * rh;
    if (i % 2 === 0) page.drawRectangle({ x: M, y: top - rh + 8, width: W - 2 * M, height: rh, color: WASH });
    t(k, M + 12, top - 12, { size: 10, color: MUTED });
    t(v, W - M - 12, top - 12, { size: 11, font: k === "Amount" ? bold : reg, right: true });
  });
  y -= rows.length * rh + 18;

  for (const line of wrapText(`May Allah bless you for your generosity. Jazak Allah Khair! Your membership certificate has been updated and is valid until ${d.validUpto || "the date shown above"}.`, reg, 11, W - 2 * M)) { t(line, M, y, { color: BODY }); y -= 17; }

  const embed = async (u?: string | null) => {
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(u ?? "");
    if (!m) return null;
    try { const b = Uint8Array.from(Buffer.from(m[2], "base64")); return m[1] === "png" ? await pdf.embedPng(b) : await pdf.embedJpg(b); } catch { return null; }
  };
  const [sig, stamp] = await Promise.all([embed(d.signature), embed(d.stamp)]);
  const sy = y - 90;
  if (sig) { const k = Math.min(150 / sig.width, 46 / sig.height); page.drawImage(sig, { x: W - M - 95 - (sig.width * k) / 2, y: sy + 3, width: sig.width * k, height: sig.height * k }); }
  if (stamp) page.drawImage(stamp, { x: W - M - 208, y: sy - 6, width: 84, height: 84, opacity: 0.88, rotate: degrees(10) });
  page.drawLine({ start: { x: W - M - 190, y: sy }, end: { x: W - M, y: sy }, thickness: 0.8, color: MUTED });
  t("President", W - M - 95 - bold.widthOfTextAtSize("President", 10) / 2, sy - 14, { size: 10, font: bold });
  t(d.org.name, W - M - 95 - reg.widthOfTextAtSize(winAnsi(d.org.name), 9) / 2, sy - 27, { size: 9, color: MUTED });

  page.drawLine({ start: { x: M, y: 70 }, end: { x: W - M, y: 70 }, thickness: 0.5, color: LINE });
  t("This is a computer-generated letter. A signature is not required.", M, 54, { size: 8.5, color: MUTED });
  t([d.org.phone, d.org.email].filter(Boolean).join("   |   "), M, 42, { size: 8.5, color: MUTED });
  return pdf.save();
}
