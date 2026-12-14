"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModule, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { cloudinaryConfigured, deletePrivatePhoto, uploadPrivatePhoto } from "@/lib/cloudinary";
import { CNIC_RE, formatCnic } from "@/lib/format";
import { sniffImage } from "@/lib/image-sniff";
import { createClient } from "@/lib/supabase/server";

const text = (max: number) => z.string().trim().max(max);
const date = z.string().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "date");

const schema = z.object({
  id: z.string().uuid(),
  full_name: text(120).min(2),
  father_name: text(120),
  cnic: z.string().transform(formatCnic).refine((v) => CNIC_RE.test(v), "cnic"),
  dob: date,
  gender: text(20),
  profession: text(80),
  mobile: text(20),
  email: text(200).refine((v) => v === "" || z.string().email().safeParse(v).success, "email"),
  province: text(40).min(2),
  address: text(400),
  membership_type: text(60).min(2),
  registered_on: date.refine((v) => v !== "", "date"),
});

const FIELDS = Object.keys(schema.shape).filter((k) => k !== "id");
const norm = (v: unknown) => String(v ?? "").trim();

/** A staff member (Members part) asks for a correction. Nothing changes until the super admin approves. */
export async function requestMemberChange(formData: FormData) {
  const staff = await requireModule("members");
  const raw = Object.fromEntries([...Object.keys(schema.shape), "reason"].map((k) => [k, String(formData.get(k) ?? "")]));
  const back = `/admin/members/${raw.id}/edit`;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) flash(back, "error", "Please check: " + [...new Set(parsed.error.issues.map((i) => String(i.path[0]).replace(/_/g, " ")))].join(", "));
  const reason = String(raw.reason).trim().slice(0, 500);
  if (reason.length < 3) flash(back, "error", "Write the reason for this correction.");
  const { id, ...v } = parsed.data;
  const db = await createClient();
  const { data: m } = await db.from("members").select(FIELDS.join(",")).eq("id", id).maybeSingle();
  if (!m) flash("/admin/members", "error", "Member not found.");
  const cur = m as unknown as Record<string, unknown>;
  const changes: Record<string, string> = {}, before: Record<string, string> = {};
  for (const k of FIELDS) if (norm((v as Record<string, unknown>)[k]) !== norm(cur[k])) { changes[k] = norm((v as Record<string, unknown>)[k]); before[k] = norm(cur[k]); }
  if (!Object.keys(changes).length) flash(back, "error", "Nothing was changed.");
  const { count } = await db.from("member_change_requests").select("id", { count: "exact", head: true }).eq("member_id", id).eq("status", "Pending");
  if ((count ?? 0) > 0) flash(back, "error", "A correction for this member is already waiting for the super admin.");
  const { error } = await db.from("member_change_requests").insert({ member_id: id, requested_by: staff.id, changes, before, reason });
  if (error) flash(back, "error", "Could not send the request. Did you run migration 0013?");
  await audit(staff.id, "request_change", "members", id, { fields: Object.keys(changes) });
  revalidatePath("/admin/members/requests");
  flash(`/admin/members/requests`, "ok", "Sent to the super admin. The member changes only after approval.");
}

/** The super admin approves (the change is applied now) or rejects a staff member's correction. */
export async function decideMemberChange(formData: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const p = z.object({ id: z.string().uuid(), to: z.enum(["Approved", "Rejected"]), note: text(300) }).safeParse(Object.fromEntries(["id", "to", "note"].map((k) => [k, String(formData.get(k) ?? "")])));
  const BACK = "/admin/members/requests";
  if (!p.success) flash(BACK, "error", "Bad request.");
  const db = await createClient();
  const { data: r } = await db.from("member_change_requests").select("id, member_id, changes, status").eq("id", p.data.id).maybeSingle();
  if (!r || r.status !== "Pending") flash(BACK, "error", "This request was already decided.");
  if (p.data.to === "Approved") {
    // Only the known fields, validated again, are applied.
    const ch = (r!.changes ?? {}) as Record<string, string>;
    const { data: cur } = await db.from("members").select(FIELDS.join(",")).eq("id", r!.member_id).maybeSingle();
    if (!cur) flash(BACK, "error", "The member no longer exists.");
    const merged = { ...(cur as unknown as Record<string, unknown>), ...Object.fromEntries(Object.entries(ch).filter(([k]) => FIELDS.includes(k))), id: r!.member_id };
    const ok = schema.safeParse(Object.fromEntries(Object.entries(merged).map(([k, x]) => [k, String(x ?? "")])));
    if (!ok.success) flash(BACK, "error", "The requested values are not valid any more: " + [...new Set(ok.error.issues.map((i) => String(i.path[0]).replace(/_/g, " ")))].join(", "));
    const { id: _id, ...v } = ok.data;
    const { data, error } = await db.from("members").update({ ...v, dob: v.dob || null, email: v.email || null }).eq("id", r!.member_id).select("id");
    if (error?.code === "23505") flash(BACK, "error", "Another member already has this CNIC, so the change cannot be applied.");
    if (error || !data?.length) flash(BACK, "error", "Could not apply the change.");
    if ("cnic" in ch || "full_name" in ch) await db.from("charity_donations").update({ cnic: v.cnic, donor_name: v.full_name }).eq("member_id", r!.member_id);
  }
  await db.from("member_change_requests").update({ status: p.data.to, decided_by: staff.id, decided_at: new Date().toISOString(), decision_note: p.data.note }).eq("id", p.data.id);
  await audit(staff.id, p.data.to === "Approved" ? "approve_change" : "reject_change", "members", r!.member_id, { request: p.data.id });
  revalidatePath("/admin/members"); revalidatePath(BACK); revalidatePath(`/admin/members/${r!.member_id}`);
  flash(BACK, "ok", p.data.to === "Approved" ? "Approved. The member's details are changed." : "Rejected. Nothing was changed.");
}

export async function correctMember(formData: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const raw = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(formData.get(k) ?? "")]));
  const back = `/admin/members/${raw.id}/edit`;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) flash(back, "error", "Please check: " + [...new Set(parsed.error.issues.map((i) => String(i.path[0]).replace(/_/g, " ")))].join(", "));
  const { id, ...v } = parsed.data;

  const db = await createClient();
  const before = await db.from("members").select(Object.keys(v).join(",")).eq("id", id).maybeSingle();
  if (!before.data) flash("/admin/members", "error", "Member not found.");

  const { data, error } = await db.from("members").update({ ...v, dob: v.dob || null, email: v.email || null }).eq("id", id).select("id");
  if (error?.code === "23505") flash(back, "error", "Another member already has this CNIC.");
  if (error || !data?.length) flash(back, "error", "Could not save.");

  // The member's own donation records follow the corrected CNIC and name, so their ledger stays complete.
  const don = await db.from("charity_donations").update({ cnic: v.cnic, donor_name: v.full_name }).eq("member_id", id);
  await audit(staff.id, "correct", "members", id, { from: before.data as unknown as Record<string, unknown>, to: v });
  revalidatePath("/admin/members");
  if (don.error) flash(back, "error", "Member saved, but the donation records were not updated. Press Save again.");
  flash(`/admin/members/${id}`, "ok", "Member details corrected.");
}

export async function replaceMemberPhoto(formData: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) flash("/admin/members", "error", "Bad request.");
  const back = `/admin/members/${id.data}/edit`;
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0 || file.size > 2 * 1024 * 1024) flash(back, "error", "Choose a photo first.");
  const bytes = new Uint8Array(await (file as File).arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) flash(back, "error", "That file is not a JPG, PNG or WebP photo.");
  if (!cloudinaryConfigured()) flash(back, "error", "Photo uploads are not set up (Cloudinary keys are missing).");

  const db = await createClient();
  const { data: m } = await db.from("members").select("registration_no, photo_url").eq("id", id.data!).maybeSingle();
  if (!m) flash("/admin/members", "error", "Member not found.");

  let photoId = "";
  try {
    photoId = await uploadPrivatePhoto(bytes, kind!.mime, `members/${m!.registration_no}-${Date.now()}`);
  } catch {
    flash(back, "error", "The photo could not be uploaded. Please try again.");
  }
  const { data, error } = await db.from("members").update({ photo_url: photoId }).eq("id", id.data!).select("id");
  if (error || !data?.length) {
    await deletePrivatePhoto(photoId);
    flash(back, "error", "Could not save the photo.");
  }
  if (m!.photo_url) await deletePrivatePhoto(m!.photo_url);
  await audit(staff.id, "correct_photo", "members", id.data!);
  revalidatePath(`/admin/members/${id.data}`);
  flash(`/admin/members/${id.data}`, "ok", "Photo changed.");
}
