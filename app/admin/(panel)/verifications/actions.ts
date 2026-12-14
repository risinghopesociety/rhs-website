"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { audit, flash, logCase } from "@/lib/admin/util";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  id: z.string().uuid(),
  result: z.enum(["Approved", "Rejected"]),
  note: z.string().trim().min(5).max(1000),
});

/** The member sent to look at the applicant writes the field report once: deserving or not, with comments.
    It does not move the case; the super admin decides afterwards. */
export async function saveVerification(fd: FormData) {
  const staff = await requireStaff();
  const id = String(fd.get("id") ?? "");
  const back = `/admin/verifications/${id}`;
  const p = schema.safeParse({ id, result: String(fd.get("result") ?? ""), note: String(fd.get("note") ?? "") });
  if (!p.success) flash(back, "error", "Choose deserving or not deserving, and write your comments (at least 5 letters).");
  const v = p.data!;
  const db = createAdminClient();
  if (!db) flash(back, "error", "The service key is not set on the server.");
  const { data: g } = await db!.from("grant_requests").select("assigned_user, status, decision, verification_status").eq("id", v.id).maybeSingle();
  if (!g || g.assigned_user !== staff.id) flash("/admin/verifications", "error", "That case is not assigned to you.");
  if (g!.status !== "Assigned" || g!.decision !== "" || g!.verification_status) flash(back, "error", "This verification is already done. Nothing more is needed from you.");
  const change = { verification_status: v.result, verification_note: v.note, updated_at: new Date().toISOString() };
  const { data, error } = await db!.from("grant_requests").update(change).eq("id", v.id).eq("assigned_user", staff.id).eq("verification_status", "").select("id");
  if (error || !data?.length) flash(back, "error", "Could not save. Please try again.");
  await audit(staff.id, "field_report", "grant_requests", v.id, change);
  await logCase(v.id, staff, "reported", `${v.result === "Approved" ? "Deserving" : "Not deserving"}: ${v.note}`);
  revalidatePath("/admin/verifications");
  flash(back, "ok", "Thank you. Your verification report is saved and sent to the office. Nothing more is needed from you.");
}
