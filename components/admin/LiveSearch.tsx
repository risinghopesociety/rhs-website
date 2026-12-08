"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Spinner } from "@/components/Busy";
import { inputCls } from "./ui";

/** The list filters itself while you type; no button to press. */
export function LiveSearch({ label }: { label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("q") ?? "";
  const [value, setValue] = useState(current);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (value.trim() === current) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      for (const k of ["page", "ok", "error"]) next.delete(k);
      if (value.trim()) next.set("q", value.trim());
      else next.delete("q");
      start(() => router.replace(`${pathname}?${next}`, { scroll: false }));
    }, 350);
    return () => clearTimeout(timer);
  }, [value, current, params, pathname, router]);

  return (
    <div className="relative mb-5 max-w-xl">
      <input type="search" value={value} onChange={(e) => setValue(e.target.value)} placeholder={label} aria-label={label} className={`${inputCls} mt-0 pe-10`} />
      {pending && <span className="absolute end-3 top-1/2 -translate-y-1/2 text-muted"><Spinner /></span>}
    </div>
  );
}
