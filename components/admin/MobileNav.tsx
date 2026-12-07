"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import { AdminNav } from "./AdminNav";

/**
 * Phone / tablet top bar with a full-height menu drawer.
 * It closes by itself after you tap a link, on Escape, and when you tap outside; the page behind it stops scrolling while it is open.
 */
export function MobileNav({ links, current, footer }: { links: { href: string; label: string }[]; current: string; footer: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const active = links.filter((l) => (l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href))).sort((a, b) => b.href.length - a.href.length)[0];
  return (
    <header className={`sticky top-0 z-40 border-b border-line bg-white pt-[env(safe-area-inset-top)] lg:hidden ${open ? "admin-drawer-open" : ""}`}>
      <div className="flex h-14 items-center gap-3 px-4">
        <LogoMark className="size-9 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-display text-base font-semibold text-ink">{active?.label ?? current}</span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="admin-drawer"
          aria-label={open ? "Close menu" : "Open menu"}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-ink hover:bg-wash"
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>

      {open && (
        <>
          <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-x-0 bottom-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-40 bg-ink/40" />
          <div
            id="admin-drawer"
            className="fixed inset-x-0 bottom-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-50 flex max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] flex-col overflow-y-auto overscroll-contain rounded-b-2xl border-b border-line bg-white shadow-sm sm:inset-x-auto sm:end-0 sm:w-80 sm:border-s"
          >
            <AdminNav links={links} className="grid gap-1 px-3 py-3" />
            <div className="mt-auto border-t border-line px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-sm">{footer}</div>
          </div>
        </>
      )}
    </header>
  );
}
