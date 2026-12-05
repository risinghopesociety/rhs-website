"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { allow, clientIp } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().toLowerCase().email().max(200);

/** Step 1: email a one-time code. */
export async function requestCode(formData: FormData) {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) redirect("/admin/forgot?e=invalid");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect("/admin/forgot?e=config");
  const db = createAdminClient();
  if (db && !(await allow(db, `reset:ip:${await clientIp()}`, 5))) redirect("/admin/forgot?e=rate");
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data);
  redirect(`/admin/forgot?step=code&email=${encodeURIComponent(email.data)}`); // same answer whether or not the email exists
}

/** Step 2: check the code and set the new password. */
export async function resetWithCode(formData: FormData) {
  const email = emailSchema.safeParse(formData.get("email"));
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  const pw = String(formData.get("password") ?? "");
  const again = String(formData.get("again") ?? "");
  if (!email.success) redirect("/admin/forgot?e=invalid");
  const back = (e: string) => redirect(`/admin/forgot?step=code&email=${encodeURIComponent(email.data)}&e=${e}`);
  if (!/^\d{6,10}$/.test(code)) back("code");
  if (pw.length < 8 || pw.length > 200) back("short");
  if (pw !== again) back("match");
  const db = createAdminClient();
  if (db && !(await allow(db, `resetcode:${email.data}`, 8))) back("rate");
  const supabase = await createClient();
  const v = await supabase.auth.verifyOtp({ email: email.data, token: code, type: "recovery" });
  if (v.error) back("bad");
  const u = await supabase.auth.updateUser({ password: pw });
  if (u.error) back("fail");
  await supabase.auth.signOut();
  redirect("/admin/login?e=reset");
}
