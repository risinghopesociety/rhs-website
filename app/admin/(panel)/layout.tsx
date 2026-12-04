import { LogoMark } from "@/components/Logo";
import { NAV, requireStaff } from "@/lib/admin/auth";
import { signOut } from "../login/actions";
import { PBtn } from "@/components/Busy";
import { AdminNav } from "@/components/admin/AdminNav";

const ROLE_LABEL = { super_admin: "Super admin", editor: "Editor", finance: "Finance", viewer: "Viewer" } as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const links = NAV.filter((n) => n.roles.includes(staff.role));
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <header className="sticky top-0 z-30 border-b border-line bg-white lg:hidden">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
            <LogoMark className="size-9" />
            <span className="font-display text-base font-semibold text-ink">RHS staff</span>
            <span className="ms-auto rounded-full border border-line px-4 py-1.5 text-sm font-medium text-ink group-open:border-ink group-open:bg-wash">Menu</span>
          </summary>
          <AdminNav links={links} className="grid gap-1 border-t border-line px-3 py-3" />
        </details>
      </header>
      <aside className="hidden border-e border-line bg-white lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-6 py-6">
          <LogoMark className="size-10" />
          <span className="font-display text-lg font-semibold text-ink">RHS staff</span>
        </div>
        <AdminNav links={links} className="space-y-1 px-4" />
        <div className="mx-4 mt-6 border-t border-line px-2 py-5 text-sm">
          <p className="truncate font-semibold text-ink">{staff.name}</p>
          <p className="text-muted">{ROLE_LABEL[staff.role]}</p>
          <form action={signOut} className="mt-3"><PBtn className="font-medium text-ink underline">Sign out</PBtn></form>
        </div>
      </aside>
      <main className="min-w-0 bg-wash px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        {children}
        <form action={signOut} className="mt-10 lg:hidden"><PBtn className="font-medium text-ink underline">Sign out ({staff.name})</PBtn></form>
      </main>
    </div>
  );
}
