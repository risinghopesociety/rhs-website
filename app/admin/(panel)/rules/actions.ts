"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { WRITE_MEMBERS, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const BACK = "/admin/rules";
const rule = z.object({ label: z.string().trim().max(60), min_amount: z.coerce.number().min(0).max(1_000_000_000), days: z.coerce.number().int().min(1).max(36500) });

export async function addRule(fd: FormData) {
  const staff = await requireStaff(WRITE_MEMBERS);
  const p = rule.safeParse({ label: fd.get("label") ?? "", min_amount: fd.get("min_amount"), days: fd.get("days") });
  if (!p.success) flash(BACK, "error", "Enter a minimum amount and a number of days (1 or more).");
  const { error } = await (await createClient()).from("validation_rules").insert(p.data);
  if (error) flash(BACK, "error", error.code === "23505" ? "A rule with that minimum amount already exists." : "Could not save the rule.");
  await audit(staff.id, "add", "validation_rules", null, p.data);
  revalidatePath(BACK);
  flash(BACK, "ok", "Rule added.");
}

export async function deleteRule(fd: FormData) {
  const staff = await requireStaff(WRITE_MEMBERS);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) flash(BACK, "error", "Bad request.");
  const { error } = await (await createClient()).from("validation_rules").delete().eq("id", id.data!);
  if (error) flash(BACK, "error", "Could not delete the rule.");
  await audit(staff.id, "delete", "validation_rules", id.data!);
  revalidatePath(BACK);
  flash(BACK, "ok", "Rule deleted. Past donations keep the days they already earned.");
}
