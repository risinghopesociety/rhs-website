"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { SITE_URL } from "@/lib/card-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export async function requestReset(formData: FormData) {
  const email = z.string().trim().email().max(200).safeParse(formData.get("email"));
  if (!email.success) redirect("/admin/forgot?e=invalid");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect("/admin/forgot?e=config");
  const db = createAdminClient();
  if (db && !(await allow(db, `reset:ip:${await clientIp()}`, 5))) redirect("/admin/forgot?e=rate");
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${SITE_URL}/admin/auth/callback` });
  redirect("/admin/forgot?sent=1"); // same answer whether or not the email exists
}
