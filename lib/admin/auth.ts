import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "super_admin" | "editor" | "finance" | "viewer";
export type Staff = { id: string; email: string; name: string; role: Role | null };

export async function getStaff(): Promise<Staff | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
  return { id: user.id, email: user.email ?? "", name: profile?.full_name || user.email || "", role: (profile?.role as Role | null) ?? null };
}

/** Use at the top of every admin page and action. A signed-in account with no role gets nothing. */
export async function requireStaff(roles?: Role[]): Promise<Staff & { role: Role }> {
  const s = await getStaff();
  if (!s) redirect("/admin/login");
  if (!s.role) redirect("/admin/login?e=noaccess");
  if (roles && !roles.includes(s.role)) redirect("/admin?e=forbidden");
  return s as Staff & { role: Role };
}

export const WRITE_MEMBERS: Role[] = ["super_admin", "finance"];
export const can = (role: Role, allowed: Role[]) => allowed.includes(role);

type NavItem = { href: string; label: string; roles: Role[] };

export const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", roles: ["super_admin", "editor", "finance", "viewer"] },
  { href: "/admin/members", label: "Members", roles: ["super_admin", "editor", "finance", "viewer"] },
  { href: "/admin/donations", label: "Charity entry", roles: ["super_admin", "finance", "viewer"] },
  { href: "/admin/banks", label: "Donate Us (banks)", roles: ["super_admin", "finance"] },
  { href: "/admin/help", label: "Charity help", roles: ["super_admin", "finance", "viewer"] },
  { href: "/admin/cashbook", label: "Cash book", roles: ["super_admin", "finance", "viewer"] },
  { href: "/admin/messages", label: "Messages", roles: ["super_admin", "editor", "finance"] },
];

/** The buttons shown at the top of the "Setup" section. */
export const SETUP: NavItem[] = [
  { href: "/admin/content/home", label: "Home page", roles: ["super_admin", "editor"] },
  { href: "/admin/content/news", label: "News", roles: ["super_admin", "editor"] },
  { href: "/admin/content/stories", label: "Stories", roles: ["super_admin", "editor"] },
  { href: "/admin/content/work", label: "Our work", roles: ["super_admin", "editor"] },
  { href: "/admin/content/team", label: "Team", roles: ["super_admin", "editor"] },
  { href: "/admin/settings", label: "Settings", roles: ["super_admin", "editor"] },
  { href: "/admin/rules", label: "Donation rules", roles: ["super_admin", "finance", "editor", "viewer"] },
  { href: "/admin/app", label: "Android app", roles: ["super_admin", "editor"] },
  { href: "/admin/health", label: "System check", roles: ["super_admin"] },
];
