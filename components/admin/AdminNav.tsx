"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { activeChild, isActive, type NavLink } from "./nav-active";
import { ChevronDown } from "@/components/icons";
import { cn } from "@/lib/utils";
import { LinkSpinner } from "@/components/Busy";

const row = "flex items-center justify-between gap-2 min-h-12 whitespace-nowrap rounded-lg px-4 py-3 text-base font-medium transition-colors";

/** A menu with sub-pages. It is open while you are inside it, and you can open or close it yourself. */
function Group({ link, pathname }: { link: NavLink; pathname: string }) {
  const inside = isActive(pathname, link);
  const [mine, setMine] = useState<boolean | null>(null); // null = follow the page
  const open = mine ?? inside;
  const current = activeChild(pathname, link);
  const id = `grp-${link.label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div>
      <button type="button" onClick={() => setMine(!open)} aria-expanded={open} aria-controls={id}
        className={cn(row, "w-full", inside ? "font-semibold text-ink" : "text-muted hover:bg-wash hover:text-ink")}>
        <span>{link.label}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div id={id} className="ms-4 mt-1 space-y-1 border-s border-line ps-2">
          {link.children!.map((c) => (
            <Link key={c.href} href={c.href} aria-current={current === c ? "page" : undefined}
              className={cn(row, "min-h-11 py-2.5 text-[0.95rem]", current === c ? "bg-wash-strong font-semibold text-ink" : "text-muted hover:bg-wash hover:text-ink")}>
              <span>{c.label}</span>
              <LinkSpinner />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** Staff navigation: Airbnb-style pill links, the current section is highlighted. */
export function AdminNav({ links, className }: { links: NavLink[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className={className}>
      {links.map((n) =>
        n.children ? (
          <Group key={n.label} link={n} pathname={pathname} />
        ) : (
          <Link key={n.label} href={n.href} aria-current={isActive(pathname, n) ? "page" : undefined}
            className={cn(row, isActive(pathname, n) ? "bg-wash-strong font-semibold text-ink" : "text-muted hover:bg-wash hover:text-ink")}>
            <span>{n.label}</span>
            <LinkSpinner />
          </Link>
        ),
      )}
    </nav>
  );
}
