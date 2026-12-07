"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";
import { allow, clientIp } from "@/lib/rate-limit";
import { isLocale, type Locale } from "@/lib/i18n";

export type ContactState = {
  status: "idle" | "ok" | "error";
  message?: string;
  errors?: Partial<Record<"name" | "email" | "message", string>>;
};

const text = {
  name: { en: "Enter your name.", ur: "اپنا نام لکھیں۔" },
  email: { en: "Enter a valid email address.", ur: "درست ای میل ایڈریس لکھیں۔" },
  message: { en: "Write a message (at least 5 characters).", ur: "پیغام لکھیں (کم از کم 5 حروف)۔" },
  ok: { en: "Message sent. We will reply soon.", ur: "پیغام بھیج دیا گیا۔ ہم جلد جواب دیں گے۔" },
  fail: {
    en: "Could not send your message. Please try again or message us on WhatsApp.",
    ur: "پیغام نہیں بھیجا جا سکا۔ دوبارہ کوشش کریں یا واٹس ایپ پر پیغام کریں۔",
  },
  rate: { en: "Too many messages from this device. Please try again later or message us on WhatsApp.", ur: "اس ڈیوائس سے بہت زیادہ پیغامات بھیجے گئے۔ بعد میں کوشش کریں یا واٹس ایپ پر پیغام کریں۔" },
  human: { en: "Spam check failed. Please try again.", ur: "اسپام چیک ناکام رہا۔ دوبارہ کوشش کریں۔" },
} as const;

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().max(200).refine((v) => v === "" || z.string().email().safeParse(v).success),
  message: z.string().trim().min(5).max(4000),
});

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const rawLang = String(formData.get("lang") ?? "en");
  const lang: Locale = isLocale(rawLang) ? rawLang : "en";

  // Honeypot: real people never fill this hidden field.
  if (String(formData.get("website") ?? "") !== "") return { status: "ok", message: text.ok[lang] };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") ?? "",
    message: formData.get("message"),
  });
  if (!parsed.success) {
    const errors: NonNullable<ContactState["errors"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as "name" | "email" | "message";
      errors[key] = text[key][lang];
    }
    return { status: "error", errors };
  }

  const human = await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? "") || null);
  if (!human) return { status: "error", message: text.human[lang] };

  const db = createAdminClient();
  if (!db) return { status: "error", message: text.fail[lang] };

  // At most 5 messages per hour from one IP address.
  if (!(await allow(db, `contact:ip:${await clientIp()}`, 5))) return { status: "error", message: text.rate[lang] };

  const row = { name: parsed.data.name, email: parsed.data.email || null, message: parsed.data.message };
  let { error } = await db.from("contact_messages").insert({ ...row, lang });
  // Column `lang` comes with migration 0007; until it is run, still accept the message.
  if (error && (error.code === "PGRST204" || error.code === "42703")) ({ error } = await db.from("contact_messages").insert(row));
  if (error) return { status: "error", message: text.fail[lang] };
  return { status: "ok", message: text.ok[lang] };
}
