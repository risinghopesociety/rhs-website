import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { NAV, requireStaff } from "@/lib/admin/auth";
import { signOut } from "../login/actions";
import { PBtn } from "@/components/Busy";

const ROLE_LABEL = { super_admin: "Super admin", editor: "Editor", finance: "Finance", viewer: "Viewer" } as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const links = NAV.filter((n) => n.roles.includes(staff.role));
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <header className="sticky top-0 z-30 bg-ink text-white lg:hidden">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
            <span className="rounded-lg bg-white p-1"><LogoMark className="size-8" /></span>
            <span className="font-display text-lg font-semibold">RHS staff</span>
            <span className="ms-auto rounded-full border border-white/30 px-4 py-1.5 text-sm group-open:bg-white group-open:text-ink">Menu</span>
          </summary>
          <nav aria-label="Admin" className="grid gap-1 border-t border-white/10 px-3 py-3">
            {links.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-xl px-4 py-3 text-base hover:bg-white/10">{n.label}</Link>
            ))}
          </nav>
        </details>
      </header>
      <aside className="hidden bg-ink text-white/80 lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="rounded-xl bg-white p-1"><LogoMark className="size-9" /></span>
          <span className="font-display text-lg font-semibold text-white">RHS staff</span>
        </div>
        <nav aria-label="Admin" className="space-y-1 px-3">
          {links.map((n) => (
            <Link key={n.href} href={n.href} className="block whitespace-nowrap rounded-xl px-4 py-2.5 hover:bg-white/10 hover:text-white">{n.label}</Link>
          ))}
        </nav>
        <div className="hidden border-t border-white/10 px-5 py-5 text-sm lg:mt-6 lg:block">
          <p className="truncate font-medium text-white">{staff.name}</p>
          <p className="text-white/60">{ROLE_LABEL[staff.role]}</p>
          <form action={signOut} className="mt-3"><PBtn className="text-gold hover:underline">Sign out</PBtn></form>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        {children}
        <form action={signOut} className="mt-10 lg:hidden"><PBtn className="text-green underline">Sign out ({staff.name})</PBtn></form>
      </main>
    </div>
  );
}
