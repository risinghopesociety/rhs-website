"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, type NavLink } from "./nav-active";
import { cn } from "@/lib/utils";
import { LinkSpinner } from "@/components/Busy";

/** Staff navigation: Airbnb-style pill links, the current section is highlighted. */
export function AdminNav({ links, className }: { links: NavLink[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className={className}>
      {links.map((n) => (
        <Link
          key={n.label}
          href={n.href}
          aria-current={isActive(pathname, n) ? "page" : undefined}
          className={cn(
            "flex items-center justify-between gap-2 min-h-12 whitespace-nowrap rounded-lg px-4 py-3 text-base font-medium transition-colors",
            isActive(pathname, n) ? "bg-wash-strong font-semibold text-ink" : "text-muted hover:bg-wash hover:text-ink",
          )}
        >
          <span>{n.label}</span>
          <LinkSpinner />
        </Link>
      ))}
    </nav>
  );
}
