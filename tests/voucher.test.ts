import assert from "node:assert/strict";
import test from "node:test";
import { amountInWords } from "../lib/voucher-pdf";

test("amount in words uses lakh and crore", () => {
  assert.equal(amountInWords(0), "Zero");
  assert.equal(amountInWords(5000), "Five Thousand");
  assert.equal(amountInWords(125000), "One Lakh Twenty Five Thousand");
  assert.equal(amountInWords(12_345_678), "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight");
  assert.equal(amountInWords(1250.75), "One Thousand Two Hundred Fifty");
});
