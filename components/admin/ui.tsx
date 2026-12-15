import Link from "next/link";
import { Children, cloneElement, isValidElement } from "react";
import { cn } from "@/lib/utils";

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <p role={error ? "alert" : "status"} className={cn("mb-6 rounded-2xl px-4 py-3 font-medium", error ? "bg-danger/10 text-danger" : "bg-ok-wash text-ok-deep")}>
      {error ?? ok}
    </p>
  );
}

const badge: Record<string, string> = {
  Active: "bg-ok-wash text-ok-deep",
  Underprocess: "bg-green-wash text-green-deep",
  Expired: "bg-wash-strong text-muted",
  Banned: "bg-danger/10 text-danger",
  New: "bg-green-wash text-green-deep",
  Assigned: "bg-wash text-ink",
  "Under Process": "bg-gold-wash text-gold-deep",
  Completed: "bg-ok-wash text-ok-deep",
  Closed: "bg-line text-ink-soft",
  Approved: "bg-ok-wash text-ok-deep",
  Rejected: "bg-danger/10 text-danger",
  Verified: "bg-ok-wash text-ok-deep",
  "Not deserving": "bg-danger/10 text-danger",
  Pending: "bg-gold-wash text-gold-deep",
  Cancelled: "bg-danger/10 text-danger",
};
export const Badge = ({ value }: { value: string }) => (
  <span className={cn("inline-block shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold", badge[value] ?? "bg-wash text-ink")}>{value}</span>
);

export const H1 = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div className="mb-6 min-w-0 sm:mb-8">
    <h1 className="break-words font-semibold">{children}</h1>
    {sub && <p className="mt-2 text-muted">{sub}</p>}
  </div>
);

export const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <section className={cn("rounded-2xl border border-line bg-surface card-flat p-4 sm:p-6", className)}>{children}</section>
);

export const inputCls = "mt-1.5 min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-base text-ink focus:border-ink focus:shadow-[0_0_0_1px_#222] focus:outline-none";
export const btnCls = "inline-flex items-center justify-center btn-press h-12 rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep disabled:bg-green-disabled";
export const btn2Cls = "inline-flex min-h-11 items-center justify-center rounded-lg border border-ink bg-white px-5 py-2.5 font-medium text-ink hover:bg-wash";
/** Search box that sits next to its button on one line, even on a 320px phone. */
export const searchInputCls = inputCls.replace("w-full", "flex-1") + " mt-0 min-w-0";

/** Save / Cancel row: pinned to the bottom of the screen on phones so the Save button is always in reach. */
export function StickyActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 flex gap-3 border-t border-line bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
      {children}
    </div>
  );
}

export function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return <label htmlFor={htmlFor} className="text-sm font-medium text-ink">{children}</label>;
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  // Give every cell its column name so phones can show "Label: value" cards instead of a wide table.
  const rows = Children.map(children, (tr) =>
    isValidElement<{ children?: React.ReactNode }>(tr)
      ? cloneElement(tr, undefined, Children.map(tr.props.children, (td, i) => (isValidElement<{ label?: string }>(td) ? cloneElement(td, { label: head[i] }) : td)))
      : tr,
  );
  return (
    <div className="rounded-2xl border border-line bg-surface card-flat md:overflow-x-auto">
      <table className="rtable w-full text-start text-[0.95rem]">
        <thead className="border-b border-line bg-wash text-sm text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{rows}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-muted">{empty}</p>}
    </div>
  );
}
export const Td = ({ children, className, label }: { children?: React.ReactNode; className?: string; label?: string }) => (
  <td data-label={label} className={cn("px-4 py-3 align-top", className)}>{children}</td>
);

export function Pager({ base, params, page, total, size }: { base: string; params: Record<string, string | undefined>; page: number; total: number; size: number }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    q.set("page", String(p));
    return `${base}?${q}`;
  };
  return (
    <nav className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between" aria-label="Pages">
      <span className="text-muted">Page {page} of {pages} · {total} records</span>
      <span className="flex gap-2 [&>a]:flex-1 sm:[&>a]:flex-none">
        {page > 1 && <Link href={href(page - 1)} className={btn2Cls}>Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className={btn2Cls}>Next</Link>}
      </span>
    </nav>
  );
}

export const rs = (n: number | string | null | undefined) => `Rs. ${Number(n ?? 0).toLocaleString("en-PK")}`;
export const dmy = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("-") : "—");
