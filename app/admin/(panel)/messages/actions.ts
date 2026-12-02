"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

export async function toggleRead(fd: FormData) {
  await requireStaff(["super_admin", "editor", "finance"]);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) flash("/admin/messages", "error", "Bad request.");
  const { error } = await (await createClient()).from("contact_messages").update({ is_read: fd.get("to") === "1" }).eq("id", id.data!);
  if (error) flash("/admin/messages", "error", "Could not update the message.");
  revalidatePath("/admin/messages");
  flash("/admin/messages", "ok", "Updated.");
}
