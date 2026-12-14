"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MODULES, cleanModules, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { createAdminClient } from "@/lib/supabase/admin";

const LIST = "/admin/users";
const base = {
  full_name: z.string().trim().min(2, "name").max(100),
  phone: z.string().trim().max(30),
  role: z.enum(["super_admin", "editor", "finance", "viewer"]).transform((r) => (r === "super_admin" ? r : "viewer")),
};
/** The one part of the office chosen on the form (one person, one job). A super admin needs none (has all). */
const modulesOf = (fd: FormData, role: string) => (role === "super_admin" ? [] : cleanModules(fd.getAll("modules").map(String)).slice(0, 1));
void MODULES;
const password = z.string().min(10, "password").max(72);
const create = z.object({ ...base, email: z.string().trim().toLowerCase().email("email").max(120), password });
const update = z.object({ ...base, id: z.string().uuid(), new_password: z.union([z.literal(""), password]) });
const idOnly = z.object({ id: z.string().uuid(), to: z.enum(["on", "off"]) });

const fields = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")]));
const NEED = (e: z.ZodError) => "Check: " + e.issues.map((i) => String(i.message)).join(", ") + ". The password needs at least 10 characters.";

export async function createUser(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const back = LIST;
  const p = create.safeParse(fields(fd, ["full_name", "phone", "role", "email", "password"]));
  if (!p.success) flash(back, "error", NEED(p.error));
  const db = createAdminClient();
  if (!db) flash(back, "error", "The service key is not set on the server, so users cannot be created.");
  const v = p.data;
  const { data, error } = await db!.auth.admin.createUser({ email: v.email, password: v.password, email_confirm: true, user_metadata: { full_name: v.full_name } });
  if (error || !data.user) flash(back, "error", /already|registered|exists/i.test(error?.message ?? "") ? "This email already has an account." : "Could not create the user.");
  // The database creates a profile with no role; here it gets its name, phone and role.
  const up = await db!.from("profiles").upsert({ id: data!.user!.id, full_name: v.full_name, phone: v.phone, role: v.role, modules: modulesOf(fd, v.role), is_active: true });
  if (up.error) {
    await db!.auth.admin.deleteUser(data!.user!.id); // do not leave an account without a role
    flash(back, "error", "Could not save the user's role. Did you run migrations 0009 and 0012?");
  }
  await audit(staff.id, "create_user", "profiles", data!.user!.id, { email: v.email, role: v.role, modules: modulesOf(fd, v.role) });
  revalidatePath(LIST);
  flash(LIST, "ok", `User ${v.full_name} created. Give them the email and the password you typed.`);
}

async function otherSuperAdmins(db: NonNullable<ReturnType<typeof createAdminClient>>, exceptId: string) {
  const { count } = await db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "super_admin").eq("is_active", true).neq("id", exceptId);
  return count ?? 0;
}

export async function updateUser(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const p = update.safeParse(fields(fd, ["id", "full_name", "phone", "role", "new_password"]));
  const back = `${LIST}/${String(fd.get("id") ?? "")}`;
  if (!p.success) flash(back, "error", NEED(p.error));
  const v = p.data;
  const db = createAdminClient();
  if (!db) flash(back, "error", "The service key is not set on the server.");
  if (v.id === staff.id && v.role !== "super_admin") flash(back, "error", "You cannot take your own super admin role away. Ask another super admin.");
  if (v.role !== "super_admin" && (await otherSuperAdmins(db!, v.id)) === 0 && v.id !== staff.id) {
    const { data: cur } = await db!.from("profiles").select("role").eq("id", v.id).maybeSingle();
    if (cur?.role === "super_admin") flash(back, "error", "There must always be at least one super admin.");
  }
  const { error } = await db!.from("profiles").update({ full_name: v.full_name, phone: v.phone, role: v.role, modules: modulesOf(fd, v.role) }).eq("id", v.id);
  if (error) flash(back, "error", "Could not save.");
  if (v.new_password) {
    const r = await db!.auth.admin.updateUserById(v.id, { password: v.new_password });
    if (r.error) flash(back, "error", "Saved, but the new password was not accepted.");
  }
  await audit(staff.id, "update_user", "profiles", v.id, { role: v.role, modules: modulesOf(fd, v.role), password_changed: !!v.new_password });
  revalidatePath(LIST);
  flash(back, "ok", v.new_password ? "Saved. The password was changed." : "Saved.");
}

/** Switch an account off (it can no longer sign in or open anything) or back on. */
export async function setUserActive(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const p = idOnly.safeParse(fields(fd, ["id", "to"]));
  if (!p.success) flash(LIST, "error", "Bad request.");
  const { id, to } = p.data;
  const back = `${LIST}/${id}`;
  if (id === staff.id) flash(back, "error", "You cannot switch off your own account.");
  const db = createAdminClient();
  if (!db) flash(back, "error", "The service key is not set on the server.");
  if (to === "off") {
    const { data: cur } = await db!.from("profiles").select("role").eq("id", id).maybeSingle();
    if (cur?.role === "super_admin" && (await otherSuperAdmins(db!, id)) === 0) flash(back, "error", "There must always be at least one active super admin.");
  }
  const { error } = await db!.from("profiles").update({ is_active: to === "on" }).eq("id", id);
  if (error) flash(back, "error", "Could not save. Did you run migration 0009?");
  await db!.auth.admin.updateUserById(id, { ban_duration: to === "off" ? "876000h" : "none" });
  await audit(staff.id, to === "off" ? "disable_user" : "enable_user", "profiles", id);
  revalidatePath(LIST);
  flash(back, "ok", to === "off" ? "Account switched off." : "Account switched on.");
}

/** Delete an account for good. Only when the person has no open case and no work history; otherwise it is switched off instead. */
export async function deleteUser(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) flash(LIST, "error", "Bad request.");
  if (id === staff.id) flash(LIST, "error", "You cannot delete your own account.");
  const db = createAdminClient();
  if (!db) flash(LIST, "error", "The service key is not set on the server.");
  const { data: cur } = await db!.from("profiles").select("role, full_name").eq("id", id).maybeSingle();
  if (!cur) flash(LIST, "error", "That user was not found.");
  if (cur!.role === "super_admin" && (await otherSuperAdmins(db!, id)) === 0) flash(LIST, "error", "There must always be at least one active super admin.");
  const { count } = await db!.from("grant_requests").select("id", { count: "exact", head: true }).eq("assigned_user", id).neq("status", "Closed");
  if (count) flash(LIST, "error", `${cur!.full_name || "This person"} still has ${count} open case${count > 1 ? "s" : ""}. Give them to someone else first.`);
  const { error } = await db!.auth.admin.deleteUser(id);
  if (error) {
    // Old work (cash entries, history) points to this account, so it cannot disappear: switch it off instead.
    await db!.from("profiles").update({ is_active: false }).eq("id", id);
    await db!.auth.admin.updateUserById(id, { ban_duration: "876000h" });
    await audit(staff.id, "disable_user", "profiles", id, { reason: "delete blocked by history" });
    revalidatePath(LIST);
    flash(LIST, "ok", `${cur!.full_name || "The user"} has work history, so the account could not be erased. It is switched off and can no longer sign in.`);
  }
  await audit(staff.id, "delete_user", "profiles", id, { name: cur!.full_name });
  revalidatePath(LIST);
  flash(LIST, "ok", `User ${cur!.full_name || ""} deleted.`);
}
