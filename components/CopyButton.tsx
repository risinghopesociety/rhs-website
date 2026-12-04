"use client";

import { CheckIcon3D as Check, CopyIcon3D as Copy } from "@/components/Icons3D";
import { useState } from "react";

export function CopyButton({ value, label, doneLabel }: { value: string; label: string; doneLabel: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          /* clipboard blocked: the number is still visible to copy by hand */
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-ink/40"
    >
      {done ? <Check className="size-4 text-green" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{done ? doneLabel : label}</span>
    </button>
  );
}
