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

const quick = z.object({ id: z.string().uuid(), to: z.enum(["Active", "Expired", "Banned"]), filter: z.enum(["", "Underprocess", "Active", "Expired", "Banned"]), q: z.string().max(60) });

/** Approve / expire / ban straight from the list. */
export async function quickStatus(formData: FormData) {
  const staff = await requireStaff(WRITE_MEMBERS);
  const parsed = quick.safeParse(Object.fromEntries(Object.keys(quick.shape).map((k) => [k, String(formData.get(k) ?? "")])));
  if (!parsed.success) flash("/admin/members", "error", "Bad request.");
  const v = parsed.data;
  const back = `/admin/members?${new URLSearchParams({ ...(v.filter && { status: v.filter }), ...(v.q && { q: v.q }) })}`;

  const db = await createClient();
  const before = await db.from("members").select("status, valid_upto, full_name").eq("id", v.id).maybeSingle();
  if (!before.data) flash(back, "error", "Member not found.");
  // An Active member with a past date still counts as Expired, so say what to do instead of pretending it worked.
  if (v.to === "Active" && before.data!.valid_upto && before.data!.valid_upto < todayKarachi()) {
    flash(back, "error", "The validity date has passed. Add a charity entry, or open the member and change the date.");
  }

  const { data, error } = await db.from("members").update({ status: v.to, expired_on: v.to === "Expired" ? todayKarachi() : null }).eq("id", v.id).select("id");
  if (error || !data?.length) flash(back, "error", "Could not save. You may not have permission.");
  await audit(staff.id, "update", "members", v.id, { from: before.data, to: { status: v.to } });
  revalidatePath("/admin/members");
  flash(back, "ok", `${before.data!.full_name} is now ${v.to}.`);
}
