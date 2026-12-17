import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { isoDmy, type CostLine } from "./case-ledger";
import { latinOnly, winAnsi, wrapText } from "./pdf-text";

export type CaseReportPdf = {
  org: { name: string; tagline: string; phone: string; email: string };
  title: string;
  place: string;
  detail: string;
  beneficiary: { name: string; cnic: string; helpType: string };
  appliedOn: string; assignedOn: string; completedOn: string;
  assignedTo: string; assignedContact: string;
  verificationStatus: string; verificationNote: string;
  amountApproved: number | null;
  ledger: { lines: CostLine[]; debit: number; credit: number; total: number } | null;
  generatedOn: string;
  caseNo: string;
  timeline: { date: string; step: string }[];
  /** JPEG bytes of the verification photos (only when allowed by the office). */
  verificationPhotos?: Uint8Array[];
  verificationLocation?: string;
  /** JPEG bytes of the project photos (the first is the cover). */
  photos?: Uint8Array[];
  signature?: string | null;
  stamp?: string | null;
};

const RAUSCH = rgb(1, 0.22, 0.361), RAUSCH_WASH = rgb(1, 0.945, 0.953), INK = rgb(0.133, 0.133, 0.133), BODY = rgb(0.247, 0.247, 0.247);
const MUTED = rgb(0.416, 0.416, 0.416), LINE = rgb(0.867, 0.867, 0.867), WASH = rgb(0.969, 0.969, 0.969);
const A4 = { w: 595.28, h: 841.89 }, M = 40, W = A4.w - 2 * M;
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const money = (n: number) => "Rs. " + num(n);

/** A4 profile of a finished charity case: who was helped, the timeline, the verification report and (if allowed) the cost ledger. */
export async function buildCaseReportPdf(input: CaseReportPdf): Promise<Uint8Array> {
  const d: CaseReportPdf = { ...input, title: latinOnly(input.title) || input.beneficiary.helpType, place: latinOnly(input.place), detail: latinOnly(input.detail), verificationNote: latinOnly(input.verificationNote) };
  const pdf = await PDFDocument.create();
  pdf.setTitle(winAnsi(`Case report - ${d.title}`));
  pdf.setAuthor(winAnsi(d.org.name));
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  type Opt = { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; align?: "right" };
  let page: PDFPage = pdf.addPage([A4.w, A4.h]);
  let y = 0;
  const text = (s: string, x: number, yy: number, o: Opt = {}) => {
    const size = o.size ?? 10, font = o.font ?? regular, str = winAnsi(s);
    const w = font.widthOfTextAtSize(str, size);
    page.drawText(str, { x: o.align === "right" ? x - w : x, y: yy, size, font, color: o.color ?? INK });
  };
  const header = (first: boolean) => {
    page.drawRectangle({ x: 0, y: A4.h - 90, width: A4.w, height: 4, color: RAUSCH });
    text(d.org.name, M, A4.h - 44, { size: 20, font: bold });
    text(d.org.tagline, M, A4.h - 62, { size: 10, color: MUTED });
    text([d.org.phone, d.org.email].filter(Boolean).join("   |   "), M, A4.h - 77, { size: 8.5, color: MUTED });
    text("CASE PROGRESS REPORT", A4.w - M, A4.h - 44, { size: 12, font: bold, color: RAUSCH, align: "right" });
    text(first ? `Report date: ${d.generatedOn}` : winAnsi(d.title).slice(0, 50), A4.w - M, A4.h - 62, { size: 9.5, color: MUTED, align: "right" });
    y = A4.h - 124;
  };
  const ensure = (h: number) => { if (y - h < M + 40) { page = pdf.addPage([A4.w, A4.h]); header(false); } };
  header(true);

  // title
  for (const line of wrapText(d.title, bold, 18, W).slice(0, 3)) { text(line, M, y, { size: 18, font: bold }); y -= 22; }
  if (d.place) { text(d.place, M, y, { size: 10, color: MUTED }); y -= 14; }
  y -= 12;

  const section = (label: string) => { ensure(60); text(label.toUpperCase(), M, y, { size: 8.5, font: bold, color: RAUSCH }); y -= 8; page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.6, color: LINE }); y -= 16; };
  const row = (label: string, value: string) => {
    const lines = wrapText(value || "-", bold, 10, W - 150);
    ensure(lines.length * 13 + 8);
    text(label, M, y, { size: 9.5, color: MUTED });
    lines.forEach((l, i) => text(l, M + 150, y - i * 13, { size: 10, font: bold }));
    y -= lines.length * 13 + 5;
  };
  const para = (value: string) => {
    for (const part of value.split("\n")) for (const l of wrapText(part, regular, 10, W)) { ensure(16); text(l, M, y, { size: 10, color: BODY }); y -= 14; }
  };

  let partNo = 0;
  const part = (label: string) => { partNo += 1; section(`Part ${partNo}: ${label}`); };
  const shotsOf = async (list?: Uint8Array[]) => {
    const out: Awaited<ReturnType<typeof pdf.embedJpg>>[] = [];
    for (const b of (list ?? []).slice(0, 6)) { try { out.push(await pdf.embedJpg(b)); } catch { /* skip a broken photo */ } }
    return out;
  };
  const drawShots = (shots: Awaited<ReturnType<typeof pdf.embedJpg>>[]) => {
    const gap = 10, cw = (W - gap) / 2, ch = 150;
    for (let i = 0; i < shots.length; i += 2) {
      ensure(ch + 10);
      shots.slice(i, i + 2).forEach((im, j) => {
        const k = Math.min(cw / im.width, ch / im.height), w = im.width * k, h = im.height * k;
        const x = M + j * (cw + gap);
        page.drawRectangle({ x, y: y - ch, width: cw, height: ch, color: WASH });
        page.drawImage(im, { x: x + (cw - w) / 2, y: y - ch + (ch - h) / 2, width: w, height: h });
      });
      y -= ch + gap;
    }
    y -= 6;
  };
  const vShots = await shotsOf(d.verificationPhotos);
  const pShots = await shotsOf(d.photos);

  // what is inside this report
  const parts = ["Case summary", "Step by step timeline", "Field verification", d.ledger ? "Funds and costs" : "Funds", ...(d.detail || pShots.length ? ["Project completion"] : []), "Authorisation"];
  ensure(40 + parts.length * 14);
  page.drawRectangle({ x: M, y: y - parts.length * 14 - 18, width: W, height: parts.length * 14 + 34, color: WASH });
  text("CONTENTS OF THIS REPORT", M + 12, y, { size: 8.5, font: bold, color: MUTED });
  parts.forEach((p, i) => text(`Part ${i + 1}   ${p}`, M + 12, y - 16 - i * 14, { size: 10 }));
  y -= parts.length * 14 + 40;

  part("Case summary");
  row("Case no.", d.caseNo);
  row("Beneficiary", d.beneficiary.name);
  row("CNIC", d.beneficiary.cnic);
  row("Type of help", d.beneficiary.helpType);
  if (d.amountApproved !== null) row("Amount approved", money(d.amountApproved));
  row("Case status", "Completed and closed");
  y -= 8;

  part("Step by step timeline");
  for (const [i, st] of d.timeline.entries()) {
    ensure(34);
    page.drawCircle({ x: M + 5, y: y + 3, size: 3.5, color: RAUSCH });
    if (i < d.timeline.length - 1) page.drawLine({ start: { x: M + 5, y: y - 1 }, end: { x: M + 5, y: y - 21 }, thickness: 0.8, color: LINE });
    text(st.date, M + 18, y, { size: 9.5, font: bold, color: MUTED });
    for (const [k, l] of wrapText(st.step, regular, 10, W - 120).entries()) text(l, M + 100, y - k * 12, { size: 10 });
    y -= Math.max(1, wrapText(st.step, regular, 10, W - 120).length) * 12 + 10;
  }
  y -= 6;

  part("Field verification");
  row("Verified by", d.assignedTo);
  row("Contact number", d.assignedContact);
  row("Result", d.verificationStatus === "Approved" ? "Deserving (approved)" : d.verificationStatus);
  if (d.verificationNote) { text("Comments of the member", M, y, { size: 9.5, color: MUTED }); y -= 15; para(d.verificationNote); }
  if (d.verificationLocation) {
    y -= 4;
    row("Place of the visit", "Google Maps");
    for (const l of wrapText(d.verificationLocation, regular, 8.5, W)) { ensure(14); text(l, M, y, { size: 8.5, color: MUTED }); y -= 12; }
  }
  if (vShots.length) { y -= 6; ensure(180); text("Photos taken during verification", M, y, { size: 9.5, color: MUTED }); y -= 10; drawShots(vShots); }
  y -= 10;

  part(d.ledger ? "Funds and costs" : "Funds");
  if (d.amountApproved !== null) row("Amount approved", money(d.amountApproved));
  if (d.ledger) { row("Total cost", money(d.ledger.total)); y -= 4; }
  else { para("The detailed cost ledger of this case is not published."); y -= 6; }

  if (d.ledger) {
    text("COST LEDGER", M, y, { size: 8.5, font: bold, color: MUTED }); y -= 14;
    const X = { date: M + 8, det: M + 78, dr: M + 360, cr: M + 435, tot: M + W - 8 };
    const head = () => {
      page.drawRectangle({ x: M, y: y - 7, width: W, height: 20, color: WASH });
      const h = { size: 8, font: bold, color: MUTED } as const;
      text("DATE", X.date, y, h); text("DETAILS", X.det, y, h); text("DR (Rs.)", X.dr, y, { ...h, align: "right" }); text("CR (Rs.)", X.cr, y, { ...h, align: "right" }); text("TOTAL (Rs.)", X.tot, y, { ...h, align: "right" });
      y -= 22;
    };
    head();
    if (!d.ledger.lines.length) { text("No cost entries.", X.date, y, { color: MUTED }); y -= 20; }
    for (const c of d.ledger.lines) {
      const lines = wrapText(c.details, regular, 9.5, X.dr - X.det - 50);
      if (y - lines.length * 12 < M + 40) { page = pdf.addPage([A4.w, A4.h]); header(false); head(); }
      page.drawLine({ start: { x: M, y: y - 6 - (lines.length - 1) * 12 }, end: { x: M + W, y: y - 6 - (lines.length - 1) * 12 }, thickness: 0.5, color: LINE });
      text(isoDmy(c.date), X.date, y, { size: 9.5 });
      lines.forEach((l, i) => text(l, X.det, y - i * 12, { size: 9.5, color: BODY }));
      if (c.debit) text(num(c.debit), X.dr, y, { size: 9.5, align: "right" });
      if (c.credit) text(num(c.credit), X.cr, y, { size: 9.5, align: "right" });
      text(num(c.total), X.tot, y, { size: 9.5, font: bold, align: "right" });
      y -= lines.length * 12 + 8;
    }
    ensure(40);
    page.drawRectangle({ x: M, y: y - 10, width: W, height: 28, color: RAUSCH_WASH });
    text("TOTAL COST", X.date, y, { size: 10, font: bold });
    text(num(d.ledger.debit), X.dr, y, { size: 10, font: bold, align: "right" });
    text(num(d.ledger.credit), X.cr, y, { size: 10, font: bold, align: "right" });
    text(money(d.ledger.total), X.tot, y, { size: 11, font: bold, color: RAUSCH, align: "right" });
    y -= 40;
  }

  if (d.detail || pShots.length) {
    part("Project completion");
    if (d.detail) { para(d.detail); y -= 8; }
    if (pShots.length) { ensure(180); text("Photos of the finished project", M, y, { size: 9.5, color: MUTED }); y -= 10; drawShots(pShots); }
    y -= 6;
  }

  part("Authorisation");
  para(`This report is a record of case ${d.caseNo || ""} of ${d.org.name}, prepared from the office records: the application, the field verification, the funds issued and the completion of the project.`);
  y -= 6;
  // signature + stamp
  ensure(75);
  const embedUrl = async (u?: string | null) => {
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(u ?? "");
    if (!m) return null;
    try { const b = Uint8Array.from(Buffer.from(m[2], "base64")); return m[1] === "png" ? await pdf.embedPng(b) : await pdf.embedJpg(b); } catch { return null; }
  };
  const [sig, stamp] = await Promise.all([embedUrl(d.signature), embedUrl(d.stamp)]);
  const sy = y - 58;
  if (sig) { const k = Math.min(150 / sig.width, 46 / sig.height); page.drawImage(sig, { x: A4.w - M - 95 - (sig.width * k) / 2, y: sy + 3, width: sig.width * k, height: sig.height * k }); }
  if (stamp) page.drawImage(stamp, { x: A4.w - M - 208, y: sy - 6, width: 80, height: 80, opacity: 0.88, rotate: degrees(10) });
  page.drawLine({ start: { x: A4.w - M - 190, y: sy }, end: { x: A4.w - M, y: sy }, thickness: 0.8, color: MUTED });
  text("AUTHORIZED SIGNATURE", A4.w - M - 95 - bold.widthOfTextAtSize("AUTHORIZED SIGNATURE", 8) / 2, sy - 14, { size: 8, font: bold, color: MUTED });
  text(`Thank you for supporting ${d.org.name}.`, M, sy - 14, { size: 9, color: MUTED });

  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: M - 6 }, end: { x: M + W, y: M - 6 }, thickness: 0.5, color: LINE });
    p.drawText(winAnsi("Computer-generated progress report. The CNIC is partly hidden for the beneficiary's privacy."), { x: M, y: M - 18, size: 8, font: regular, color: MUTED });
    const label = `Page ${i + 1} of ${pages.length}`;
    p.drawText(label, { x: M + W - regular.widthOfTextAtSize(label, 8), y: M - 18, size: 8, font: regular, color: MUTED });
  });
  return pdf.save();
}
