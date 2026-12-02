import assert from "node:assert/strict";
import { test } from "node:test";
import { nameSize, oneLineSize, textWidth, wrapLines } from "../lib/card-layout";

test("wrapping keeps every line within the width and respects the line limit", () => {
  const addr = "House No. 123, Street 4, Mohallah Islamabad Colony, Khairpur Tamewali, Tehsil Ahmedpur East, District Bahawalpur, Punjab, near the old water tank behind the main bazaar, opposite the government girls high school and the post office";
  const lines = wrapLines(addr, 24, 560, 3);
  assert.ok(lines.length <= 3);
  for (const l of lines) assert.ok(textWidth(l, 24) <= 560 + 40, l);
  assert.ok(lines[lines.length - 1].endsWith("…"), "long text is cut with an ellipsis");
  assert.deepEqual(wrapLines("Short", 24, 560, 3), ["Short"]);
  assert.deepEqual(wrapLines("", 24, 560, 3), []);
});

test("names shrink as they grow", () => {
  assert.ok(nameSize("Ali Raza") > nameSize("Muhammad Abdul Rehman Khan Niazi") );
  assert.ok(nameSize("x".repeat(45)) <= 26);
  assert.ok(oneLineSize("a@b.pk") > oneLineSize("very.long.email.address.for.a.member@example-organisation.com"));
});
