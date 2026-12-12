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
