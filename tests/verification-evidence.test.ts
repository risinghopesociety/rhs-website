import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanLocation } from "../lib/verification-evidence";

test("empty location is allowed", () => assert.equal(cleanLocation("  "), ""));
test("latitude and longitude become a Google Maps link", () => assert.equal(cleanLocation("29.3, 71.0"), "https://www.google.com/maps?q=29.3,71"));
test("Google Maps links are kept", () => {
  assert.equal(cleanLocation("https://maps.app.goo.gl/abc123"), "https://maps.app.goo.gl/abc123");
  assert.ok(cleanLocation("https://www.google.com/maps/place/X/@29.3,71.0,17z"));
});
test("other places are refused", () => {
  assert.equal(cleanLocation("http://www.google.com/maps"), null);
  assert.equal(cleanLocation("https://evil.example/maps"), null);
  assert.equal(cleanLocation("95,200"), null);
  assert.equal(cleanLocation("javascript:alert(1)"), null);
});
