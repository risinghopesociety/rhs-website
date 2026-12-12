import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "super_admin" | "editor" | "finance" | "viewer";

/** The parts of the office the super admin can give to a staff member. (The Dashboard is for everyone; Users stays with the super admin.) */
export const MODULES = [
  { key: "members", label: "Members", help: "Member list, cards and certificates, corrections." },
  { key: "donations", label: "Charity entry", help: "Enter charity received from donors." },
  { key: "cashbook", label: "Cash book", help: "See the cash book and add cash entries." },
  { key: "help", label: "Charity help", help: "All charity cases: assign, approve or reject, costs, put on the website." },
  { key: "messages", label: "Messages", help: "Read and answer contact messages." },
  { key: "setup", label: "Setup", help: "Website content, settings, bank accounts, donation rules, Android app." },
] as const;
export type Module = (typeof MODULES)[number]["key"];
const MODULE_KEYS = MODULES.map((m) => m.key) as string[];
export const cleanModules = (v: unknown): Module[] => (Array.isArray(v) ? v.filter((x): x is Module => typeof x === "string" && MODULE_KEYS.includes(x)) : []);

export type Staff = { id: string; email: string; name: string; role: Role | null; modules: Module[] };

export async function getStaff(): Promise<Staff | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
  // Separate, tolerant queries: these columns come from migrations 0009 and 0012.
  const { data: act } = await supabase.from("profiles").select("is_active").eq("id", user.id).maybeSingle();
  const { data: mod } = await supabase.from("profiles").select("modules").eq("id", user.id).maybeSingle();
  const off = act?.is_active === false;
  return { id: user.id, email: user.email ?? "", name: profile?.full_name || user.email || "", role: off ? null : ((profile?.role as Role | null) ?? null), modules: cleanModules(mod?.modules) };
}

/** Use at the top of every admin page and action. A signed-in account with no role gets nothing. */
export async function requireStaff(roles?: Role[]): Promise<Staff & { role: Role }> {
  const s = await getStaff();
  if (!s) redirect("/admin/login");
  if (!s.role) redirect("/admin/login?e=noaccess");
  if (roles && !roles.includes(s.role)) redirect("/admin?e=forbidden");
  return s as Staff & { role: Role };
}

/** The super admin can do everything; everyone else only in the parts the super admin gave them. */
export const hasModule = (s: Pick<Staff, "role" | "modules">, m: Module) => s.role === "super_admin" || s.modules.includes(m);

/** Use at the top of a page or action that belongs to one part of the office. */
export async function requireModule(m: Module): Promise<Staff & { role: Role }> {
  const s = await requireStaff();
  if (!hasModule(s, m)) redirect("/admin?e=forbidden");
  return s;
}

type Access = "all" | "others" | "super" | Module;
type NavItem = { href: string; label: string; access: Access; children?: NavItem[] };
const allowed = (a: Access, s: Pick<Staff, "role" | "modules">) =>
  a === "all" ? true : a === "others" ? s.role !== "super_admin" : a === "super" ? s.role === "super_admin" : hasModule(s, a);

/** The side menu. A person sees only the parts the super admin gave them, plus "My tasks" (the cases assigned to them). */
export const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", access: "all" },
  { href: "/admin/users/tasks", label: "My tasks", access: "others" },
  {
    href: "/admin/users", label: "Users", access: "super",
    children: [
      { href: "/admin/users/new", label: "Create user", access: "super" },
      { href: "/admin/users", label: "User list", access: "super" },
      { href: "/admin/users/tasks", label: "Task assigned", access: "super" },
    ],
  },
  { href: "/admin/members", label: "Members", access: "members" },
  {
    href: "/admin/donations", label: "Charity entry & cash book", access: "all",
    children: [
      { href: "/admin/donations", label: "Charity entry", access: "donations" },
      { href: "/admin/cashbook", label: "Cash book", access: "cashbook" },
    ],
  },
  {
    href: "/admin/help", label: "Charity help", access: "help",
    children: [
      { href: "/admin/help/assigned", label: "Case assigned", access: "help" },
      { href: "/admin/help", label: "Charity help maintain", access: "help" },
    ],
  },
  { href: "/admin/messages", label: "Messages", access: "messages" },
];

/** Keep only what this person may open (a group disappears when none of its pages are allowed). */
export function visibleNav(items: NavItem[], s: Pick<Staff, "role" | "modules">): import("./nav").NavLink[] {
  return items.flatMap((n) => {
    if (!allowed(n.access, s)) return [];
    if (!n.children) return [{ href: n.href, label: n.label }];
    const kids = n.children.filter((c) => allowed(c.access, s)).map((c) => ({ href: c.href, label: c.label }));
    if (kids.length === 1) return [kids[0]]; // a group with one allowed page is just that page
    return kids.length ? [{ href: kids[0].href, label: n.label, children: kids }] : [];
  });
}

/** The buttons shown at the top of the "Setup" section. */
export const SETUP: NavItem[] = [
  { href: "/admin/content/home", label: "Home page", access: "setup" },
  { href: "/admin/content/news", label: "News", access: "setup" },
  { href: "/admin/content/stories", label: "Stories", access: "setup" },
  { href: "/admin/content/work", label: "Our work", access: "setup" },
  { href: "/admin/content/team", label: "Team", access: "setup" },
  { href: "/admin/settings", label: "Settings", access: "setup" },
  { href: "/admin/banks", label: "Donate Us (banks)", access: "setup" },
  { href: "/admin/rules", label: "Donation rules", access: "setup" },
  { href: "/admin/app", label: "Android app", access: "setup" },
  { href: "/admin/health", label: "System check", access: "setup" },
];
export const visibleSetup = (s: Pick<Staff, "role" | "modules">) => SETUP.filter((n) => allowed(n.access, s));
