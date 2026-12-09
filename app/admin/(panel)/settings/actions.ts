"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const BACK = "/admin/settings";
const s = (max: number) => z.string().trim().max(max);
const linkOrEmpty = z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v) || /^\/[^\s]*$/.test(v), "link");

const httpsOrEmpty = z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "link");

const schema = z.object({
  name_en: s(80).min(2), name_ur: s(80),
  tagline_en: s(120), tagline_ur: s(120),
  motto_en: s(120), motto_ur: s(120),
  location_en: s(160), location_ur: s(160),
  footer_en: s(300), footer_ur: s(300),
  whatsapp: z.string().trim().refine((v) => v === "" || /^\d{8,15}$/.test(v), "whatsapp"),
  email: z.string().trim().max(200).refine((v) => v === "" || z.string().email().safeParse(v).success, "email"),
  phone: s(40),
  facebook: httpsOrEmpty, instagram: httpsOrEmpty, youtube: httpsOrEmpty,
  androidApkUrl: linkOrEmpty,
  signatureUrl: linkOrEmpty,
  stampUrl: linkOrEmpty,
});

export async function saveSite(fd: FormData) {
  const staff = await requireStaff(["super_admin", "editor"]);
  const p = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) flash(BACK, "error", "Please check: " + p.error.issues.map((i) => i.path[0]).join(", "));
  const v = p.data;
  const data = {
    name: { en: v.name_en, ur: v.name_ur },
    tagline: { en: v.tagline_en, ur: v.tagline_ur },
    motto: { en: v.motto_en, ur: v.motto_ur },
    location: { en: v.location_en, ur: v.location_ur },
    footerBlurb: { en: v.footer_en, ur: v.footer_ur },
    whatsapp: v.whatsapp, email: v.email, phone: v.phone, facebook: v.facebook, instagram: v.instagram, youtube: v.youtube, androidApkUrl: v.androidApkUrl, signatureUrl: v.signatureUrl, stampUrl: v.stampUrl,
  };
  const { error } = await (await createClient()).from("site_content").upsert({ key: "site", data, updated_at: new Date().toISOString(), updated_by: staff.id });
  if (error) flash(BACK, "error", "Could not save. You may not have permission.");
  await audit(staff.id, "update", "site_content", "site");
  updateTag("content:site");
  revalidatePath("/", "layout");
  flash(BACK, "ok", "Saved. The public site is updated.");
}
