"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function setNewPassword(formData: FormData) {
  const pw = String(formData.get("password") ?? "");
  const again = String(formData.get("again") ?? "");
  if (pw.length < 8 || pw.length > 200) redirect("/admin/reset?e=short");
  if (pw !== again) redirect("/admin/reset?e=match");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/admin/login?e=link");
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) redirect("/admin/reset?e=fail");
  await supabase.auth.signOut();
  redirect("/admin/login?e=reset");
}
