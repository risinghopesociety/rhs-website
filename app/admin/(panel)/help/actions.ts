"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { hasModule, requireStaff } from "@/lib/admin/auth";
import { caseAccess } from "@/lib/admin/case-access";
import { audit, flash, logCase } from "@/lib/admin/util";
import { stageOf, stepAllowed } from "@/lib/case-stage";
import { assignableStaff } from "@/lib/admin/staff";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  id: z.string().uuid(),
  step: z.enum(["assign", "verify", "progress", "complete", "reopen"]),
  assigned_to: z.string().trim().max(120),
  assigned_contact: z.string().trim().max(60),
  assigned_user: z.union([z.literal(""), z.string().uuid()]),
  result: z.enum(["", "Approved", "Rejected"]),
  amount_approved: z.string().trim().refine((v) => v === "" || /^\d{1,12}(\.\d{1,2})?$/.test(v), "amount"),
  verification_note: z.string().trim().max(1000),
  decision_note: z.string().trim().max(1000),
});

/** Moves a case one stage forward. Each step only works from the stage before it. */
export async function updateCase(fd: FormData) {
  const staff = await requireStaff();
  const raw = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(fd.get(k) ?? "")]));
  const back = `/admin/help/${raw.id}`;
  const p = schema.safeParse(raw);
  if (!p.success) flash(back, "error", "Check: " + p.error.issues.map((i) => String(i.path[0]).replace(/_/g, " ")).join(", "));
  const v = p.data;

  // Only the person who manages charity help moves a case. The person it is assigned to writes a verification report only (verifications/actions.ts).
  const access = await caseAccess(staff, v.id);
  if (!access) flash("/admin", "error", "That case is not assigned to you.");
  if (access!.owner) flash(`/admin/verifications/${v.id}`, "error", "You can only write the verification report on this case.");
  const db = access!.owner ? createAdminClient() : await createClient();
  if (!db) flash(back, "error", "The service key is not set on the server.");
  const { data: g } = await db!.from("grant_requests").select("status, decision").eq("id", v.id).maybeSingle();
  if (!g) flash("/admin/help", "error", "Case not found.");
  if (!stepAllowed(v.step, stageOf(g!.status, g!.decision))) flash(back, "error", "This case has already moved to another stage. Check it below.");
  if (v.step === "reopen" && !hasModule(staff, "help")) flash(back, "error", "Only the person who manages charity help can reopen a case.");

  let change: Record<string, unknown>;
  let done: string;
  if (v.step === "assign") {
    // A staff member (name and phone come from their account) or any other person typed in by hand.
    let name = v.assigned_to, contact = v.assigned_contact;
    if (v.assigned_user) {
      const people = (await assignableStaff()).find((s) => s.id === v.assigned_user);
      if (!people) flash(back, "error", "That staff member cannot be chosen. Pick someone from the list.");
      name = people!.name;
      contact = v.assigned_contact || people!.phone;
    }
    if (name.length < 2) flash(back, "error", "Choose a staff member or write the name of the person the case is assigned to.");
    change = { status: "Assigned", assigned_to: name, assigned_contact: contact, assigned_user: v.assigned_user || null, assigned_at: new Date().toISOString() };
    done = `Case assigned to ${name}.`;
  } else if (v.step === "verify") {
    if (!v.result) flash(back, "error", "Choose Approved or Rejected.");
    if (v.verification_note.length < 3) flash(back, "error", "Write the verification comments.");
    const approved = v.result === "Approved";
    if (approved && !(Number(v.amount_approved) > 0)) flash(back, "error", "Enter the approved amount.");
    change = {
      status: approved ? "Under Process" : "Closed", decision: v.result,
      verification_status: v.result, verification_note: v.verification_note, decision_note: v.decision_note,
      amount_approved: approved ? Number(v.amount_approved) : null,
    };
    done = approved ? "Verification approved. The case is now under process." : "Case rejected and closed.";
  } else if (v.step === "progress") {
    change = { status: "Under Process", decision_note: v.decision_note };
    done = "Progress saved.";
  } else if (v.step === "complete") {
    change = { status: "Closed", decision_note: v.decision_note, completed_at: new Date().toISOString() };
    done = "Case completed and closed.";
  } else {
    change = { status: "New", decision: "", verification_status: "", verification_note: "", amount_approved: null, decision_note: "", assigned_at: null, completed_at: null, on_air: false, show_ledger: false };
    done = "Case reopened.";
  }

  const { data, error } = await db!.from("grant_requests").update({ ...change, updated_at: new Date().toISOString() }).eq("id", v.id).select("id");
  if (error?.code === "23505") flash(back, "error", "This person already has another open case.");
  if (error || !data?.length) flash(back, "error", "Could not save. You may not have permission.");
  await audit(staff.id, v.step, "grant_requests", v.id, change);
  const who = v.step === "assign" ? String(change.assigned_to) : "";
  await logCase(v.id, staff, v.step === "verify" ? (v.result === "Approved" ? "verified_ok" : "verified_no") : v.step,
    v.step === "assign" ? `Assigned to ${who}` : v.step === "verify" ? v.verification_note : v.decision_note);
  if (v.step === "reopen") {
    // a reopened case must not stay on the website
    const admin = createAdminClient();
    const { data: w } = (await admin?.from("works").update({ is_published: false }).eq("grant_id", v.id).select("id")) ?? { data: null };
    if (w?.length) { updateTag("works"); w.forEach((x) => updateTag(`work:${x.id}`)); revalidatePath("/[lang]/work", "page"); }
  }
  revalidatePath("/admin/help");
  flash(back, "ok", done);
}
