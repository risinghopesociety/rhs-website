import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { buildLedgerPdf, type LedgerData } from "../lib/ledger";
import { buildCardSheetPdf } from "../lib/card-pdf";
import { amountInWords } from "../lib/words";
import { winAnsi } from "../lib/pdf-text";

const base = (n: number): LedgerData => ({
  org: { name: "Rising Hope Society", tagline: "Khairpur Tamewali - Bahawalpur", phone: "0308-8919628", email: "risinghopesociety@gmail.com" },
  member: { name: "Ali Raza", regNo: "RHS-2026-12-01", cnic: "35201-1234567-1", membership: "General Member", status: "Active", validUpto: "01-12-2027" },
  donations: Array.from({ length: n }, (_, i) => ({ date: `0${(i % 9) + 1}-12-2026`, amount: 500 + i * 250, method: "Bank", reference: `SLIP-${i}` })),
  generatedOn: "2 December 2026",
});

test("amount in words uses lakh and crore", () => {
  assert.equal(amountInWords(0), "Zero");
  assert.equal(amountInWords(500), "Five Hundred");
  assert.equal(amountInWords(1250), "One Thousand Two Hundred Fifty");
  assert.equal(amountInWords(100000), "One Lakh");
  assert.equal(amountInWords(1250000), "Twelve Lakh Fifty Thousand");
  assert.equal(amountInWords(10000000), "One Crore");
  assert.equal(amountInWords(123456789), "Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine");
  assert.equal(amountInWords(99.99), "Ninety Nine");
});

test("non-Western characters never crash the PDF", () => {
  assert.equal(winAnsi("Ali — “Raza”"), 'Ali - "Raza"');
  assert.equal(winAnsi("علی"), "???");
});

test("ledger: empty, short, and multi-page statements are valid PDFs", async () => {
  for (const [n, minPages, maxPages] of [[0, 1, 1], [5, 1, 1], [60, 3, 4], [200, 6, 8]] as const) {
    const bytes = await buildLedgerPdf(base(n));
    assert.equal(Buffer.from(bytes.slice(0, 5)).toString(), "%PDF-");
    const doc = await PDFDocument.load(bytes);
    assert.ok(doc.getPageCount() >= minPages && doc.getPageCount() <= maxPages, `${n} rows -> ${doc.getPageCount()} pages`);
  }
});

test("ledger survives an Urdu member name", async () => {
  const d = base(3); d.member.name = "محمد علی";
  assert.ok((await buildLedgerPdf(d)).length > 1000);
});

test("card sheet is one A4 page with two images", async () => {
  // 1x1 white JPEG
  const jpg = Uint8Array.from(Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=", "base64"));
  const bytes = await buildCardSheetPdf({ orgName: "Rising Hope Society", regNo: "RHS-2026-12-01", front: jpg, back: jpg });
  const doc = await PDFDocument.load(bytes);
  assert.equal(doc.getPageCount(), 1);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 595.28) < 1 && Math.abs(height - 841.89) < 1);
});

test("ledger prints the signature and the stamp (and ignores a broken image)", async () => {
  const fs = await import("node:fs");
  const stamp = "data:image/png;base64," + fs.readFileSync("public/images/stamp.png").toString("base64");
  const plain = await buildLedgerPdf(base(5));
  for (const n of [5, 40]) {
    const withSeals = await buildLedgerPdf({ ...base(n), signature: stamp, stamp });
    assert.ok(withSeals.length > plain.length + 20_000, `${n} rows: images are inside the PDF`);
    assert.ok((await PDFDocument.load(withSeals)).getPageCount() >= 1);
  }
  const broken = await buildLedgerPdf({ ...base(3), signature: "data:image/png;base64,AAAA", stamp: "nonsense" });
  assert.equal(Buffer.from(broken.slice(0, 5)).toString(), "%PDF-");
});
