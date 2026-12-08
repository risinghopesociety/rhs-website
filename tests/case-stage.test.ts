import assert from "node:assert/strict";
import { test } from "node:test";
import { stageOf, stepAllowed } from "../lib/case-stage";

test("a case moves New → Assigned → Under Process → Completed", () => {
  assert.equal(stageOf("New", ""), "New");
  assert.equal(stageOf("Assigned", ""), "Assigned");
  assert.equal(stageOf("Under Process", "Approved"), "Under Process");
  assert.equal(stageOf("Closed", "Approved"), "Completed");
});

test("a rejected case is closed and never goes under process", () => {
  assert.equal(stageOf("Closed", "Rejected"), "Rejected");
  for (const step of ["assign", "verify", "progress", "complete"] as const) assert.equal(stepAllowed(step, "Rejected"), false);
});

test("stages cannot be skipped", () => {
  assert.equal(stepAllowed("verify", "New"), false);
  assert.equal(stepAllowed("complete", "Assigned"), false);
  assert.equal(stepAllowed("complete", "Under Process"), true);
});
