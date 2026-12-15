import { LogoMark } from "@/components/Logo";
import { NAV, requireStaff, visibleNav, visibleSetup } from "@/lib/admin/auth";
import { signOut } from "../login/actions";
import { PBtn } from "@/components/Busy";
import { AdminNav } from "@/components/admin/AdminNav";
import { SetupTabs } from "@/components/admin/SetupTabs";
import { MobileNav } from "@/components/admin/MobileNav";
import { ClickFeedback } from "@/components/admin/ClickFeedback";
import { Suspense } from "react";
import { getBadges } from "@/lib/admin/badges";

const ROLE_LABEL = { super_admin: "Super admin", editor: "Staff member", finance: "Staff member", viewer: "Staff member" } as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const setup = visibleSetup(staff);
  const badges = await getBadges(staff);
  const withBadge = (l: import("@/lib/admin/nav").NavLink): import("@/lib/admin/nav").NavLink => {
    if (l.children) {
      const kids = l.children.map(withBadge);
      return { ...l, children: kids, badge: kids.reduce((n, k) => n + (k.badge ?? 0), 0) || undefined };
    }
    return { ...l, badge: badges[l.href] || undefined };
  };
  const links = [
    ...visibleNav(NAV, staff).map(withBadge),
    ...(setup.length ? [{ href: setup[0].href, label: "Setup", match: setup.map((n) => n.href) }] : []),
  ];
  const who = (
    <>
      <p className="truncate font-semibold text-ink">{staff.name}</p>
      <p className="text-muted">{ROLE_LABEL[staff.role]}</p>
      <form action={signOut} className="mt-3"><PBtn className="inline-flex min-h-11 items-center font-medium text-ink underline">Sign out</PBtn></form>
    </>
  );
  return (
    <div className="admin-shell min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <Suspense fallback={null}><ClickFeedback /></Suspense>
      <MobileNav links={links} current="RHS staff" footer={who} />
      <aside className="hidden border-e border-line bg-white lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-6 py-6">
          <LogoMark className="size-10" />
          <span className="font-display text-lg font-semibold text-ink">RHS staff</span>
        </div>
        <AdminNav links={links} className="space-y-1 px-4" />
        <div className="mx-4 mt-6 border-t border-line px-2 py-5 text-sm">{who}</div>
      </aside>
      <main className="min-w-0 bg-wash px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:py-8 lg:px-10">
        <form action="/admin/search" role="search" className="mb-5 flex max-w-xl gap-2">
          <input type="search" name="q" required minLength={2} maxLength={60} aria-label="Search" placeholder="Search name, CNIC, phone, case or voucher no." className="h-12 min-w-0 flex-1 rounded-full border border-line-strong bg-surface px-5 text-base text-ink" />
          <button className="h-12 shrink-0 rounded-full bg-ink px-5 font-semibold text-white">Search</button>
        </form>
        <SetupTabs links={setup} />
        {children}
      </main>
    </div>
  );
}
