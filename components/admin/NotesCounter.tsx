"use client";

import { useState } from "react";

const DENOMS = [5000, 1000, 500, 100, 50, 20, 10, 5, 2, 1];

/** Count of currency notes (5000's ... 1's), as on a cash voucher. Optional; if filled it must equal the voucher amount. */
export function NotesCounter() {
  const [c, setC] = useState<Record<number, string>>({});
  const sum = DENOMS.reduce((s, d) => s + d * (parseInt(c[d] ?? "", 10) || 0), 0);
  const json = JSON.stringify(Object.fromEntries(DENOMS.map((d) => [d, parseInt(c[d] ?? "", 10) || 0])));
  return (
    <details className="rounded-lg border border-line p-3" open={sum > 0}>
      <summary className="cursor-pointer text-sm font-medium text-ink">Currency notes (optional){sum > 0 && <span className="ms-2 text-muted">Rs. {sum.toLocaleString("en-PK")}</span>}</summary>
      <input type="hidden" name="notes" value={sum > 0 ? json : ""} />
      <div className="mt-3 grid grid-cols-5 gap-2">
        {DENOMS.map((d) => (
          <label key={d} className="block text-center text-xs text-muted">
            {d}&apos;s
            <input type="number" inputMode="numeric" min={0} max={100000} value={c[d] ?? ""} onChange={(e) => setC({ ...c, [d]: e.target.value })} aria-label={`${d} rupee notes`}
              className="mt-1 h-11 w-full rounded-lg border border-line-strong bg-surface px-1 text-center text-base text-ink" />
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">Notes total: <strong className="text-ink">Rs. {sum.toLocaleString("en-PK")}</strong>. It must match the voucher amount.</p>
    </details>
  );
}
