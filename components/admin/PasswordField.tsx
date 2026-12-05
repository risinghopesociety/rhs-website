"use client";

import { useState } from "react";
import { Eye, EyeOff } from "@/components/icons";

/** Password box with a show / hide button. */
export function PasswordField({ id, name, label, autoComplete, minLength }: { id: string; name: string; label: string; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
      <div className="relative mt-2">
        <input id={id} name={name} type={show ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete}
          className="min-h-14 w-full rounded-lg border border-line-strong py-3.5 pl-4 pr-14 text-ink focus:border-ink focus:shadow-[0_0_0_1px_#222] focus:outline-none" />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
          className="absolute right-1 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink">
          {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
