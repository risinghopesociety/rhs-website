import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Role } from "./auth";

export type StaffUser = { id: string; name: string; email: string; phone: string; role: Role | null; active: boolean; createdAt: string };

export const ROLES: { value: Role; label: string; help: string }[] = [
  { value: "super_admin", label: "Super admin", help: "Everything, including users." },
  { value: "finance", label: "Finance", help: "Works only on the cases assigned to them." },
  { value: "editor", label: "Editor", help: "Works only on the cases assigned to them." },
  { value: "viewer", label: "Staff member", help: "Works only on the cases assigned to them." },
];
export const roleLabel = (r: Role | null) => ROLES.find((x) => x.value === r)?.label ?? "No access";

/** Every staff account with its email. Super admin pages only (uses the service key). */
export async function listStaff(): Promise<StaffUser[] | null> {
  const db = createAdminClient();
  if (!db) return null;
  const [{ data: profiles }, users] = await Promise.all([
    db.from("profiles").select("id, full_name, role, phone, is_active, created_at").order("created_at"),
    db.auth.admin.listUsers({ page: 1, perPage: 500 }),
  ]);
  const emails = new Map((users.data?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  return (profiles ?? []).map((p) => ({
    id: p.id, name: p.full_name || emails.get(p.id) || "", email: emails.get(p.id) ?? "", phone: p.phone ?? "",
    role: p.role as Role | null, active: p.is_active !== false, createdAt: p.created_at,
  }));
}

/** Active staff a case can be assigned to (name, phone, role only). */
export async function assignableStaff(): Promise<{ id: string; name: string; phone: string; role: Role }[]> {
  const db = createAdminClient();
  if (!db) return [];
  const { data } = await db.from("profiles").select("id, full_name, role, phone, is_active").not("role", "is", null).order("full_name");
  return (data ?? []).filter((p) => p.is_active !== false).map((p) => ({ id: p.id, name: p.full_name || "(no name)", phone: p.phone ?? "", role: p.role as Role }));
}
