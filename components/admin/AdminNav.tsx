"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Staff navigation: Airbnb-style pill links, the current section is highlighted. */
export function AdminNav({ links, className }: { links: { href: string; label: string }[]; className?: string }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <nav aria-label="Admin" className={className}>
      {links.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={active(n.href) ? "page" : undefined}
          className={cn(
            "block whitespace-nowrap rounded-lg px-4 py-3 text-base font-medium transition-colors",
            active(n.href) ? "bg-wash-strong font-semibold text-ink" : "text-muted hover:bg-wash hover:text-ink",
          )}
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
