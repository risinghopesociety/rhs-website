"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { WRITE_MEMBERS, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  id: z.string().uuid(),
  status: z.enum(["New", "Assigned", "Closed"]),
  decision: z.enum(["", "Approved", "Rejected"]),
  decision_note: z.string().trim().max(1000),
  amount_approved: z.string().trim().refine((v) => v === "" || (/^\d{1,12}(\.\d{1,2})?$/.test(v)), "amount"),
  assigned_to: z.string().trim().max(120),
  assigned_contact: z.string().trim().max(60),
  verification_status: z.string().trim().max(60),
  verification_note: z.string().trim().max(1000),
});

export async function updateCase(fd: FormData) {
  const staff = await requireStaff(WRITE_MEMBERS);
  const raw = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(fd.get(k) ?? "")]));
  const back = `/admin/help/${raw.id}`;
  const p = schema.safeParse(raw);
  if (!p.success) flash(back, "error", "Check: " + p.error.issues.map((i) => i.path[0]).join(", "));
  const v = p.data;
  if (v.decision === "Approved" && v.amount_approved === "") flash(back, "error", "Enter the approved amount before approving.");

  const { error } = await (await createClient()).from("grant_requests").update({
    status: v.status, decision: v.decision, decision_note: v.decision_note,
    amount_approved: v.amount_approved === "" ? null : Number(v.amount_approved),
    assigned_to: v.assigned_to, assigned_contact: v.assigned_contact,
    verification_status: v.verification_status, verification_note: v.verification_note,
    updated_at: new Date().toISOString(),
  }).eq("id", v.id);
  if (error) flash(back, "error", "Could not save. You may not have permission.");
  await audit(staff.id, "update", "grant_requests", v.id, { status: v.status, decision: v.decision });
  revalidatePath("/admin/help");
  flash(back, "ok", "Case saved.");
}
