"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { defaultHome, type HomeContent } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

const BACK = "/admin/content/home";
const SLOTS = 6;
const urlOk = (v: string) => v === "" || /^https:\/\/[^\s"'<>]+$/.test(v) || /^\/[^\s"'<>]*$/.test(v);

export async function saveHome(fd: FormData) {
  const staff = await requireStaff(["super_admin", "editor"]);
  const get = (n: string, max = 400) => String(fd.get(n) ?? "").trim().slice(0, max);
  const bi = (n: string, max?: number) => ({ en: get(`${n}_en`, max), ur: get(`${n}_ur`, max) });

  const errors: string[] = [];
  const slides: HomeContent["slides"] = [];
  for (let i = 1; i <= SLOTS; i++) {
    const image = get(`slide${i}_image`, 600);
    if (!image) continue;
    if (!urlOk(image)) errors.push(`Slide ${i}: the photo link is not valid`);
    slides.push({ image, title: bi(`slide${i}_title`, 120), caption: bi(`slide${i}_caption`, 240) });
  }
  const heroTitle = bi("hero_title", 120);
  if (!heroTitle.en) errors.push("The main headline (English) is required");
  if (!slides.length) errors.push("Keep at least one slide");
  if (errors.length) flash(BACK, "error", errors.join(". ") + ".");

  const db = await createClient();
  const { data: row } = await db.from("site_content").select("data").eq("key", "home").maybeSingle();
  const stored = (row?.data ?? {}) as Partial<HomeContent>;
  const current: HomeContent = { ...defaultHome, ...stored };

  const next: HomeContent = {
    ...current,
    hero: { ...current.hero, title: heroTitle, text: bi("hero_text", 400) },
    slides,
    purpose: { ...current.purpose, heading: bi("purpose_heading", 200), text: bi("purpose_text", 1200), noteTitle: bi("note_title", 120), noteText: bi("note_text", 500) },
    closing: { heading: bi("closing_heading", 200), text: bi("closing_text", 400) },
  };

  const { error } = await db.from("site_content").upsert({ key: "home", data: next, updated_at: new Date().toISOString(), updated_by: staff.id });
  if (error) flash(BACK, "error", "Could not save. You may not have permission.");
  await audit(staff.id, "update", "site_content", "home");
  updateTag("content:home");
  revalidatePath("/[lang]", "page");
  flash(BACK, "ok", "Home page saved. It is live on the website.");
}
