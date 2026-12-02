"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { WRITE_MEMBERS, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  id: z.string().uuid(),
  status: z.enum(["Underprocess", "Active", "Expired", "Banned"]),
  membership_type: z.string().trim().min(2).max(60),
  designation: z.string().trim().max(80),
  valid_upto: z.string().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "bad date"),
  admin_comments: z.string().trim().max(2000),
});

export async function updateMember(formData: FormData) {
  const staff = await requireStaff(WRITE_MEMBERS);
  const parsed = schema.safeParse(Object.fromEntries(["id", "status", "membership_type", "designation", "valid_upto", "admin_comments"].map((k) => [k, String(formData.get(k) ?? "")])));
  const back = `/admin/members/${String(formData.get("id") ?? "")}`;
  if (!parsed.success) flash(back, "error", "Please check the form: " + parsed.error.issues.map((i) => i.path[0]).join(", "));
  const v = parsed.data;

  const db = await createClient();
  const before = await db.from("members").select("status, valid_upto").eq("id", v.id).maybeSingle();
  if (!before.data) flash("/admin/members", "error", "Member not found.");

  const { error } = await db.from("members").update({
    status: v.status,
    membership_type: v.membership_type,
    designation: v.designation || null,
    valid_upto: v.valid_upto || null,
    admin_comments: v.admin_comments,
    expired_on: v.status === "Expired" ? todayKarachi() : null,
  }).eq("id", v.id);
  if (error) flash(back, "error", "Could not save. You may not have permission.");

  await audit(staff.id, "update", "members", v.id, { from: before.data, to: { status: v.status, valid_upto: v.valid_upto || null } });
  revalidatePath("/admin/members");
  flash(back, "ok", "Member saved.");
}
