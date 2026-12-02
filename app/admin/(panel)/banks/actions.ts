"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const BACK = "/admin/banks";
const ROLES = ["super_admin", "finance"] as const;
const bank = z.object({
  bank_name: z.string().trim().min(2).max(80),
  account_title: z.string().trim().min(2).max(120),
  account_no: z.string().trim().min(3).max(40),
  iban: z.string().trim().max(40),
  branch: z.string().trim().max(120),
});

function refresh() {
  updateTag("banks");
  revalidatePath(BACK);
  revalidatePath("/[lang]/donate", "page");
}

export async function addBank(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const p = bank.safeParse(Object.fromEntries(Object.keys(bank.shape).map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) flash(BACK, "error", "Enter the bank name, account title and account number.");
  const { error } = await (await createClient()).from("bank_accounts").insert({ ...p.data, iban: p.data.iban || null, branch: p.data.branch || null });
  if (error) flash(BACK, "error", "Could not save the account.");
  await audit(staff.id, "add", "bank_accounts", null, { bank: p.data.bank_name });
  refresh();
  flash(BACK, "ok", "Account added. It now shows on the Donate page.");
}

const idOnly = z.string().uuid();

export async function toggleBank(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const id = idOnly.safeParse(fd.get("id"));
  if (!id.success) flash(BACK, "error", "Bad request.");
  const { error } = await (await createClient()).from("bank_accounts").update({ is_active: fd.get("to") === "1" }).eq("id", id.data!);
  if (error) flash(BACK, "error", "Could not update the account.");
  await audit(staff.id, "toggle", "bank_accounts", id.data!, { active: fd.get("to") === "1" });
  refresh();
  flash(BACK, "ok", fd.get("to") === "1" ? "Account is shown on the site." : "Account is hidden from the site.");
}

export async function deleteBank(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const id = idOnly.safeParse(fd.get("id"));
  if (!id.success) flash(BACK, "error", "Bad request.");
  const { error } = await (await createClient()).from("bank_accounts").delete().eq("id", id.data!);
  if (error) flash(BACK, "error", "Could not delete the account.");
  await audit(staff.id, "delete", "bank_accounts", id.data!);
  refresh();
  flash(BACK, "ok", "Account deleted.");
}
