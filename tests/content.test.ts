import assert from "node:assert/strict";
import { test } from "node:test";
import { ENTITIES, buildPayload } from "../lib/admin/entities";
import { APK_TYPE, checkUpload } from "../lib/upload-rules";

const form = (o: Record<string, string>) => (n: string) => (n in o ? o[n] : null);

test("upload rules: allowlist, sizes", () => {
  assert.deepEqual(checkUpload("image/jpeg", 500_000), { ok: true, ext: "jpg", kind: "image" });
  assert.deepEqual(checkUpload("video/mp4", 90 * 1024 * 1024), { ok: true, ext: "mp4", kind: "video" });
  assert.equal(checkUpload("image/svg+xml", 1000).ok, false); // SVG can carry scripts
  assert.equal(checkUpload("text/html", 1000).ok, false);
  assert.equal(checkUpload("application/x-msdownload", 1000).ok, false);
  assert.equal(checkUpload("image/png", 11 * 1024 * 1024).ok, false);
  assert.equal(checkUpload("video/mp4", 101 * 1024 * 1024).ok, false);
  assert.equal(checkUpload("image/png", 0).ok, false);
  assert.equal(checkUpload("image/png", "5").ok, false);
  assert.equal(checkUpload(undefined, 5).ok, false);
});

test("news payload: valid", () => {
  const r = buildPayload(ENTITIES.news, form({ title_en: " Water pump ", title_ur: "پمپ", body_en: "Done", body_ur: "", image_url: "https://media.example.org/a.jpg", published_on: "2026-12-01", is_published: "on" }));
  assert.ok(r.ok);
  assert.deepEqual(r.data.title, { en: "Water pump", ur: "پمپ" });
  assert.equal(r.data.is_published, true);
  assert.equal(r.data.image_url, "https://media.example.org/a.jpg");
});

test("news payload: rejects missing English, bad date, script links", () => {
  const r = buildPayload(ENTITIES.news, form({ title_en: "", body_en: "x", image_url: "javascript:alert(1)", published_on: "01-12-2026" }));
  assert.ok(!r.ok);
  assert.ok(r.errors.some((e) => e.includes("Title (English)")));
  assert.ok(r.errors.some((e) => e.includes("Photo")));
  assert.ok(r.errors.some((e) => e.includes("Date")));
  assert.equal(buildPayload(ENTITIES.news, form({ title_en: "a", body_en: "b", image_url: "http://insecure.example/a.jpg", published_on: "2026-12-01" })).ok, false);
});

test("unchecked box means hidden; team order must be a whole number", () => {
  const ok = buildPayload(ENTITIES.team, form({ name_en: "Ali", role_title_en: "Chair", sort_order: "3" }));
  assert.ok(ok.ok);
  assert.equal(ok.data.is_published, false);
  assert.equal(ok.data.bio, null);
  assert.equal(buildPayload(ENTITIES.team, form({ name_en: "Ali", role_title_en: "Chair", sort_order: "2.5" })).ok, false);
});

test("work media list is validated item by item", () => {
  const good = buildPayload(ENTITIES.work, form({ title_en: "Hand pumps", media: JSON.stringify([{ type: "image", url: "https://m.example.org/1.jpg" }, { type: "video", url: "/v.mp4" }]) }));
  assert.ok(good.ok);
  assert.equal((good.data.media as unknown[]).length, 2);
  assert.equal(buildPayload(ENTITIES.work, form({ title_en: "x", media: JSON.stringify([{ type: "script", url: "https://a.b/c" }]) })).ok, false);
  assert.equal(buildPayload(ENTITIES.work, form({ title_en: "x", media: "not json" })).ok, false);
});

test("APK uploads: right type, size limit, and not accepted as an image", () => {
  assert.deepEqual(checkUpload(APK_TYPE, 20 * 1024 * 1024), { ok: true, ext: "apk", kind: "apk" });
  assert.equal(checkUpload(APK_TYPE, 101 * 1024 * 1024).ok, false);
  assert.equal(checkUpload("application/zip", 1000).ok, false);
  assert.equal(checkUpload("application/java-archive", 1000).ok, false);
});

test("menu labels follow the brief in both languages", async () => {
  const { UI } = await import("../lib/i18n");
  assert.equal(UI.nav.team.en, "Our Team");
  assert.equal(UI.nav.work.en, "Our Work");
  assert.equal(UI.nav.contact.en, "Contact Us");
  for (const k of ["team", "work", "news", "stories", "contact"] as const) assert.ok(UI.nav[k].ur.trim().length > 0);
});

test("team order accepts negative numbers but not decimals or huge values", () => {
  const base = { name_en: "Ali", role_title_en: "Chair" };
  assert.ok(buildPayload(ENTITIES.team, form({ ...base, sort_order: "-5" })).ok);
  assert.ok(!buildPayload(ENTITIES.team, form({ ...base, sort_order: "1.5" })).ok);
  assert.ok(!buildPayload(ENTITIES.team, form({ ...base, sort_order: "100001" })).ok);
});

test("work media keeps the order it was submitted in", () => {
  const items = [{ type: "video", url: "https://m.example.org/b.mp4" }, { type: "image", url: "https://m.example.org/a.jpg" }];
  const r = buildPayload(ENTITIES.work, form({ title_en: "Order", media: JSON.stringify(items) }));
  assert.ok(r.ok);
  assert.deepEqual(r.data.media, items);
});

test("work: a YouTube link is stored as its video id, other links are refused", () => {
  for (const link of ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5", "https://youtube.com/shorts/dQw4w9WgXcQ"]) {
    const r = buildPayload(ENTITIES.work, form({ title_en: "x", youtube_id: link }));
    assert.ok(r.ok && r.data.youtube_id === "dQw4w9WgXcQ", link);
  }
  assert.ok(!buildPayload(ENTITIES.work, form({ title_en: "x", youtube_id: "https://evil.example/watch?v=dQw4w9WgXcQ" })).ok);
});
