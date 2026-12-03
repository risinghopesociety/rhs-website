"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const BACK = "/admin/app";
const ROLES = ["super_admin", "editor"] as const;

const schema = z.object({
  version_name: z.string().trim().regex(/^\d+(\.\d+){0,3}$/, "version name"),
  version_code: z.coerce.number().int().min(1).max(2_000_000_000),
  apk_url: z.string().trim().max(600).regex(/^https:\/\/[^\s"'<>]+\.apk$/i, "apk"),
  size_bytes: z.coerce.number().int().min(1).max(400 * 1024 * 1024),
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
  const p = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) {
    const bad = p.error.issues.map((i) => String(i.path[0]));
    flash(BACK, "error", bad.includes("apk_url") || bad.includes("size_bytes") ? "Upload the APK file first, then press Publish." : "Check the version name (like 1.0.2) and the version code (a whole number).");
  }
  const v = p.data!;
  const base = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (base && !v.apk_url.startsWith(base + "/")) flash(BACK, "error", "The APK must be uploaded through this page.");

  const { error } = await (await createClient()).rpc("publish_app_version", {
    p_name: v.version_name, p_code: v.version_code, p_url: v.apk_url, p_size: v.size_bytes,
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
