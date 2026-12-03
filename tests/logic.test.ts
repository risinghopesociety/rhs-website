import assert from "node:assert/strict";
import { test } from "node:test";
import { dobToIso, effectiveStatus, formatCnic, formatDob, formatMobile, isoToDmy, todayKarachi } from "../lib/format";
import { grantSchema, lookupSchema, memberSchema } from "../lib/schemas";
import { sniffImage } from "../lib/image-sniff";

test("formatters add hyphens while typing", () => {
  assert.equal(formatCnic("3520112345671"), "35201-1234567-1");
  assert.equal(formatCnic("35201-12"), "35201-12");
  assert.equal(formatCnic("352011234567199999"), "35201-1234567-1");
  assert.equal(formatMobile("03001234567"), "0300-1234567");
  assert.equal(formatDob("01012000"), "01-01-2000");
});

test("dob validation", () => {
  assert.equal(dobToIso("15-08-1990", "2026-12-01"), "1990-08-15");
  assert.equal(dobToIso("31-02-1990", "2026-12-01"), null); // not a real date
  assert.equal(dobToIso("01-01-2030", "2026-12-01"), null); // future
  assert.equal(dobToIso("01-01-1800", "2026-12-01"), null); // too old
  assert.equal(dobToIso("1-1-1990", "2026-12-01"), null);
  assert.equal(isoToDmy("1990-08-15"), "15-08-1990");
});

test("member valid THROUGH valid_upto, expired the day after", () => {
  assert.equal(effectiveStatus("Active", "2026-12-01", "2026-12-01"), "Active");
  assert.equal(effectiveStatus("Active", "2026-11-30", "2026-12-01"), "Expired");
  assert.equal(effectiveStatus("Banned", "2020-01-01", "2026-12-01"), "Banned");
  assert.equal(effectiveStatus("Underprocess", null, "2026-12-01"), "Underprocess");
  assert.match(todayKarachi(new Date("2026-12-01T20:30:00Z")), /^2026-12-02$/); // already tomorrow in Pakistan
});

const goodMember = {
  cnic: "3520112345671", dob: "15081990", fullName: "Ali Raza", fatherName: "Raza Khan", gender: "Male",
  profession: "Teacher", mobile: "03001234567", email: "", province: "Punjab", membershipType: "General Member",
  address: "Street 1, Khairpur Tamewali",
};

test("member schema accepts good input and normalises it", () => {
  const r = memberSchema.safeParse(goodMember);
  assert.ok(r.success);
  assert.equal(r.data.cnic, "35201-1234567-1");
  assert.equal(r.data.mobile, "0300-1234567");
  assert.equal(r.data.dob, "15-08-1990");
});

test("member schema rejects bad input with error keys", () => {
  const r = memberSchema.safeParse({ ...goodMember, cnic: "123", mobile: "0411", dob: "99999999", gender: "x", email: "no" });
  assert.ok(!r.success);
  const keys = Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));
  assert.equal(keys.cnic, "e_cnic");
  assert.equal(keys.mobile, "e_mobile");
  assert.equal(keys.dob, "e_dob");
  assert.equal(keys.gender, "e_choice");
  assert.equal(keys.email, "e_email");
});

test("grant schema: amount must be positive", () => {
  const base = { ...goodMember, name: "Ali Raza", helpType: "Medical Help", amountRequired: "5000" };
  assert.ok(grantSchema.safeParse(base).success);
  assert.ok(!grantSchema.safeParse({ ...base, amountRequired: "0" }).success);
  assert.ok(!grantSchema.safeParse({ ...base, amountRequired: "abc" }).success);
  assert.ok(!grantSchema.safeParse({ ...base, helpType: "Gold" }).success);
});

test("lookup schema", () => {
  assert.ok(lookupSchema.safeParse({ cnic: "3520112345671", dob: "15081990" }).success);
  assert.ok(!lookupSchema.safeParse({ cnic: "", dob: "" }).success);
});

test("image sniffing trusts bytes, not names", () => {
  assert.equal(sniffImage(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.ext, "jpg");
  assert.equal(sniffImage(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))?.ext, "png");
  assert.equal(sniffImage(new TextEncoder().encode("<script>alert(1)</script>")), null);
  assert.equal(sniffImage(new TextEncoder().encode("GIF89a......")), null);
});
