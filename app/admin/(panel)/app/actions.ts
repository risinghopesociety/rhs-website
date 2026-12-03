"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { ownPublicPrefix } from "@/lib/cloudinary";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const BACK = "/admin/app";
const ROLES = ["super_admin", "editor"] as const;

const schema = z.object({
  version_name: z.string().trim().regex(/^\d+(\.\d+){0,3}$/, "version name"),
  version_code: z.coerce.number().int().min(1).max(2_000_000_000),
  apk_url: z.string().trim().max(600).regex(/^https:\/\/[^\s"'<>]+\.apk$/i, "apk"),
  size_bytes: z.union([z.literal(""), z.coerce.number().int().min(1).max(400 * 1024 * 1024)]),
  link: z.string().trim().max(600),
  notes_en: z.string().trim().max(2000),
  notes_ur: z.string().trim().max(2000),
});

function refresh() {
  updateTag("app");
  revalidatePath(BACK);
  revalidatePath("/", "layout");
}

export async function publishVersion(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const raw = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(fd.get(k) ?? "")]));
  // Either a file uploaded on this page, or a link to a file hosted elsewhere (for example a GitHub release).
  if (!raw.apk_url && raw.link) raw.apk_url = raw.link;
  const p = schema.safeParse(raw);
  if (!p.success) {
    const bad = p.error.issues.map((i) => String(i.path[0]));
    flash(BACK, "error", bad.includes("apk_url") ? "Upload the APK file first (or paste a link that ends in .apk), then press Publish." : "Check the version name (like 1.0.2) and the version code (a whole number).");
  }
  const v = p.data!;
  const own = ownPublicPrefix();
  if (!own || !v.apk_url.startsWith(own)) {
    // A link to somewhere else is allowed, but it decides what people install on their phones, so only a super admin may set it.
    if (staff.role !== "super_admin") flash(BACK, "error", "Please upload the APK file on this page.");
  }

  const { error } = await (await createClient()).rpc("publish_app_version", {
    p_name: v.version_name, p_code: v.version_code, p_url: v.apk_url, p_size: v.size_bytes === "" ? null : v.size_bytes,
    p_notes: v.notes_en || v.notes_ur ? { en: v.notes_en, ur: v.notes_ur } : null,
  });
  if (error) flash(BACK, "error", /version code must be higher/.test(error.message) ? error.message.replace(/^.*?version code/, "The version code") : "Could not publish. You may not have permission.");
  await audit(staff.id, "publish", "app_versions", null, { version: v.version_name, code: v.version_code });
  refresh();
  flash(BACK, "ok", `Version ${v.version_name} is published. The website's download button now gives this file.`);
}

export async function makeCurrent(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) flash(BACK, "error", "Bad request.");
  const { error } = await (await createClient()).rpc("set_current_app_version", { p_id: id.data! });
  if (error) flash(BACK, "error", "Could not switch the version.");
  await audit(staff.id, "set_current", "app_versions", id.data!);
  refresh();
  flash(BACK, "ok", "Switched. The download button now gives that version.");
}
