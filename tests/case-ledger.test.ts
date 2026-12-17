import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { cashLines, dmyKarachi, isoDmy, maskCnicPublic, withTotals } from "../lib/case-ledger";
import { buildCaseReportPdf, type CaseReportPdf } from "../lib/case-report-pdf";

test("case cost ledger: Dr adds, Cr takes away, oldest first", () => {
  const r = withTotals([
    { date: "2026-12-03", details: "Refund", debit: 0, credit: 500 },
    { date: "2026-12-01", details: "Medicine", debit: 2000, credit: 0 },
    { date: "2026-12-02", details: "Test", debit: 1500.5, credit: 0 },
  ]);
  assert.deepEqual(r.lines.map((l) => l.details), ["Medicine", "Test", "Refund"]);
  assert.deepEqual(r.lines.map((l) => l.total), [2000, 3500.5, 3000.5]);
  assert.equal(r.debit, 3500.5);
  assert.equal(r.credit, 500);
  assert.equal(r.total, 3000.5);
});

test("cash book: money in is Debit, money out is Credit, balance runs on", () => {
  const c = cashLines(1000, [
    { id: "1", entry_type: "Inflow", entry_date: "2026-12-01", source: "Charity", amount: "500" },
    { id: "2", entry_type: "Outflow", entry_date: "2026-12-02", source: "Case cost", amount: 1800 },
  ]);
  assert.deepEqual(c.lines.map((l) => [l.debit, l.credit, l.balance]), [[500, 0, 1500], [0, 1800, -300]]);
  assert.equal(c.closing, -300);
  assert.equal(c.debit, 500);
  assert.equal(c.credit, 1800);
});

test("public CNIC keeps the first 4 and last 3 digits", () => {
  assert.equal(maskCnicPublic("35201-1234567-1"), "3520******671");
  assert.equal(maskCnicPublic("3520112345671"), "3520******671");
  assert.equal(maskCnicPublic(""), "-");
  assert.equal(maskCnicPublic("12345"), "*****");
});

test("dates are shown dd-mm-yyyy", () => {
  assert.equal(isoDmy("2026-12-09"), "09-12-2026");
  assert.equal(dmyKarachi("2026-12-08T20:30:00Z"), "09-12-2026"); // already the next day in Pakistan
  assert.equal(dmyKarachi(null), "");
});

const report = (n: number): CaseReportPdf => ({
  org: { name: "Rising Hope Society", tagline: "Khairpur Tamewali", phone: "0300", email: "a@b.c" },
  title: "Medical help for a family", place: "Khairpur Tamewali", detail: "Treatment was arranged. ".repeat(40),
  beneficiary: { name: "Ali Raza", cnic: "3520******567", helpType: "Medical Help" },
  appliedOn: "01-12-2026", assignedOn: "02-12-2026", completedOn: "20-12-2026", assignedTo: "Sara Finance", assignedContact: "0311-2223334",
  verificationStatus: "Approved", verificationNote: "Visited the home. Genuine need. ".repeat(10), amountApproved: 40000,
  ledger: withTotals(Array.from({ length: n }, (_, i) => ({ date: "2026-12-05", details: `Medicine bill number ${i + 1} from the pharmacy near the hospital`, debit: 100 + i, credit: 0 }))),
  generatedOn: "21 December 2026",
  caseNo: "CRN-2026-12-04", verificationLocation: "https://www.google.com/maps?q=29.3,71",
  timeline: [{ date: "01-12-2026", step: "Application received" }, { date: "02-12-2026", step: "Case given to a member for field verification" }, { date: "04-12-2026", step: "Field verification report submitted" }, { date: "20-12-2026", step: "Project completed and case closed" }],
});

test("case report PDF: with and without the ledger, short and long", async () => {
  for (const n of [0, 3, 80]) {
    const bytes = await buildCaseReportPdf(report(n));
    assert.equal(Buffer.from(bytes.slice(0, 5)).toString(), "%PDF-");
    const pages = (await PDFDocument.load(bytes)).getPageCount();
    assert.ok(pages >= 1 && pages <= (n === 80 ? 7 : 3), `${n} rows -> ${pages} pages`);
  }
  const noLedger = await buildCaseReportPdf({ ...report(5), ledger: null });
  assert.ok(noLedger.length > 1000);
});

test("case report PDF survives an Urdu name", async () => {
  const r = report(2); r.beneficiary.name = "محمد علی";
  assert.ok((await buildCaseReportPdf(r)).length > 1000);
});

test("case report PDF carries the project photos", async () => {
  const sharp = (await import("sharp")).default;
  const jpg = async (w: number, h: number, c: string) => new Uint8Array(await sharp({ create: { width: w, height: h, channels: 3, background: c } }).jpeg().toBuffer());
  const photos = [await jpg(800, 600, "#c44"), await jpg(500, 900, "#4c4"), await jpg(900, 300, "#44c")];
  const plain = await buildCaseReportPdf(report(3));
  const withPhotos = await buildCaseReportPdf({ ...report(3), photos });
  assert.ok(withPhotos.length > plain.length + 3000, "photos are embedded");
  const doc = await PDFDocument.load(withPhotos);
  assert.ok(doc.getPageCount() <= 3);
  // a broken photo is skipped, not fatal
  const broken = await buildCaseReportPdf({ ...report(1), photos: [new Uint8Array([1, 2, 3]), photos[0]] });
  assert.ok(broken.length > 1000);
});
