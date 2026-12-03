"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { WRITE_MEMBERS, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  entry_type: z.enum(["Inflow", "Outflow"]),
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.string().trim().min(2).max(160),
  amount: z.coerce.number().positive().max(1_000_000_000),
  note: z.string().trim().max(500),
});

export async function addCashEntry(fd: FormData) {
  const staff = await requireStaff(WRITE_MEMBERS);
  const month = String(fd.get("m") ?? "").match(/^\d{4}-\d{2}$/) ? String(fd.get("m")) : "";
  const back = month ? `/admin/cashbook?m=${month}` : "/admin/cashbook";
  const p = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) flash(back, "error", "Choose in or out, then enter a date, a description (at least 2 letters) and an amount above zero.");
  if (p.data!.entry_date > todayKarachi()) flash(back, "error", "The date cannot be in the future.");

  const { error } = await (await createClient()).from("cash_entries").insert({ ...p.data!, created_by: staff.id });
  if (error) flash(back, "error", "Could not save. You may not have permission.");
  await audit(staff.id, "add", "cash_entries", null, { type: p.data!.entry_type, amount: p.data!.amount });
  revalidatePath("/admin/cashbook");
  flash(back, "ok", "Entry saved.");
}
