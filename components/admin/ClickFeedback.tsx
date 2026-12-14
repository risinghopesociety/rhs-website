"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Shows a moving bar at the top the moment any link in the panel is tapped, until the next page is ready.
    Without it a slow page feels stuck and people tap again. */
export function ClickFeedback() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const [busy, setBusy] = useState(false);

  useEffect(() => { setBusy(false); }, [path, search]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !u.pathname.startsWith("/admin")) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      setBusy(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBusy(false), 20000); // never leave the bar on for ever
    };
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("click", onClick, true); clearTimeout(timer); };
  }, []);

  if (!busy) return null;
  return (
    <div role="status" aria-label="Loading" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 overflow-hidden bg-green-wash">
      <div className="admin-bar h-full w-1/3 bg-green" />
    </div>
  );
}
