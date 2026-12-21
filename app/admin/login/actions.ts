"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });

export async function signIn(formData: FormData) {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) redirect("/admin/login?e=invalid");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect("/admin/login?e=config");
  // Slows down password guessing: 8 tries per email and 30 per address in 15 minutes.
  // If the limiter itself cannot answer, staff are still let in (a broken limiter must never lock the office out).
  const adb = createAdminClient();
  if (adb) {
    const hit = async (key: string, max: number) => { const r = await adb.rpc("hit_rate_limit", { p_key: key, p_max: max, p_window: "900 seconds" }); return !(r.data === false); };
    if (!(await hit(`login:email:${parsed.data.email.toLowerCase()}`, 8)) || !(await hit(`login:ip:${await clientIp()}`, 30))) redirect("/admin/login?e=rate");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect("/admin/login?e=invalid"); // same answer for a wrong email or a wrong password
  redirect("/admin");
}

export async function signOut() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}
