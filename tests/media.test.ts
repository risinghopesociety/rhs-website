import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { buildPublicUpload } from "../lib/cloudinary-sign";
import { optimize } from "../lib/media";

const creds = { cloud: "demo-cloud", key: "123456789012345", secret: "s3cr3t" };

test("the Cloudinary SDK signs exactly like Cloudinary's documentation example", () => {
  const sig = cloudinary.utils.api_sign_request({ eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 }, "abcd");
  assert.equal(sig, "bfd09f95f331f558cbd1320e67aa8d488770583e");
});

test("photo upload: signed, limited to image formats, and tamper-evident", () => {
  const u = buildPublicUpload("image", "content/2026/abc", creds, 1_800_000_000_000);
  assert.equal(u.uploadUrl, "https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
  assert.equal(u.fields.allowed_formats, "jpg,png,webp");
  assert.equal(u.fields.public_id, "content/2026/abc");
  assert.equal(u.fields.timestamp, 1_800_000_000);
  assert.equal(u.fields.api_key, creds.key);
  assert.ok(!JSON.stringify(u).includes(creds.secret), "the secret must never be sent to the browser");
  // The signature is sha1 of the sorted parameters + secret. Recompute it by hand.
  const toSign = "allowed_formats=jpg,png,webp&overwrite=false&public_id=content/2026/abc&timestamp=1800000000" + creds.secret;
  assert.equal(u.fields.signature, createHash("sha1").update(toSign).digest("hex"));
});

test("video and APK uploads use the right Cloudinary resource type", () => {
  assert.equal(buildPublicUpload("video", "content/2026/v", creds).uploadUrl, "https://api.cloudinary.com/v1_1/demo-cloud/video/upload");
  assert.equal(buildPublicUpload("video", "content/2026/v", creds).fields.allowed_formats, "mp4,webm");
  const apk = buildPublicUpload("apk", "app/Rising-Hope-Society-1.0-ab12cd34.apk", creds);
  assert.equal(apk.uploadUrl, "https://api.cloudinary.com/v1_1/demo-cloud/raw/upload");
  assert.equal("allowed_formats" in apk.fields, false);
});

test("optimize() adds f_auto,q_auto to our own Cloudinary links only", () => {
  const img = "https://res.cloudinary.com/demo-cloud/image/upload/v1700000000/content/2026/abc.jpg";
  assert.equal(optimize(img), "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto/v1700000000/content/2026/abc.jpg");
  assert.equal(optimize(img, { w: 600 }), "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_600,c_limit/v1700000000/content/2026/abc.jpg");
  assert.equal(optimize(img, { w: 300, h: 300, crop: "fill" }), "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_300,h_300,c_fill/v1700000000/content/2026/abc.jpg");
  const vid = "https://res.cloudinary.com/demo-cloud/video/upload/v1700000000/content/2026/clip.mp4";
  assert.ok(optimize(vid).includes("/video/upload/f_auto,q_auto/v1700000000/"));
  // not changed: other sites, raw files (APK), already-transformed links, empty values
  assert.equal(optimize("https://example.org/a.jpg"), "https://example.org/a.jpg");
  assert.equal(optimize("https://res.cloudinary.com/demo-cloud/raw/upload/v1/app/x.apk"), "https://res.cloudinary.com/demo-cloud/raw/upload/v1/app/x.apk");
  assert.equal(optimize("https://res.cloudinary.com/demo-cloud/image/upload/w_100/v1/a.jpg"), "https://res.cloudinary.com/demo-cloud/image/upload/w_100/v1/a.jpg");
  assert.equal(optimize(null), "");
  assert.equal(optimize("/images/slide1.jpg"), "/images/slide1.jpg");
});
