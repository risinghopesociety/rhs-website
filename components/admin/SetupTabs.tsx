"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkSpinner } from "@/components/Busy";
import { cn } from "@/lib/utils";
import { isActive, type NavLink } from "./nav-active";

/** "Setup" sub-menu: two buttons per row on phones, shown only inside the Setup section. */
export function SetupTabs({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  if (!links.some((l) => isActive(pathname, l))) return null;
  return (
    <nav aria-label="Setup" className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={isActive(pathname, l) ? "page" : undefined}
          className={cn("flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-center text-sm font-semibold",
            isActive(pathname, l) ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink")}>
          {l.label}<LinkSpinner />
        </Link>
      ))}
    </nav>
  );
}
