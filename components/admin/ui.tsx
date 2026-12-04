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
  Underprocess: "bg-gold-wash text-gold-deep",
  Expired: "bg-wash text-ink-soft",
  Banned: "bg-danger/10 text-danger",
  New: "bg-gold-wash text-gold-deep",
  Assigned: "bg-wash text-ink",
  Closed: "bg-line text-ink-soft",
  Approved: "bg-ok-wash text-ok-deep",
  Rejected: "bg-danger/10 text-danger",
};
export const Badge = ({ value }: { value: string }) => (
  <span className={cn("inline-block rounded-full px-3 py-1 text-sm font-semibold", badge[value] ?? "bg-wash text-ink")}>{value}</span>
);

export const H1 = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div className="mb-8">
    <h1 className="text-4xl font-semibold">{children}</h1>
    {sub && <p className="mt-2 text-muted">{sub}</p>}
  </div>
);

export const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <section className={cn("rounded-[1.25rem] border border-line bg-surface card-gloss p-6 card-gloss", className)}>{children}</section>
);

export const inputCls = "mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-ink shadow-[inset_0_1px_2px_rgb(0_0_0/0.05)] focus:border-ink focus:outline-none";
export const btnCls = "gloss inline-flex items-center justify-center rounded-xl bg-green px-6 py-2.5 font-semibold text-white hover:bg-green-deep";
export const btn2Cls = "inline-flex items-center justify-center rounded-xl border border-ink/25 bg-white px-6 py-2.5 font-semibold text-ink shadow-sm transition-transform hover:border-ink active:scale-[0.97]";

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
    <div className="rounded-[1.25rem] border border-line bg-surface card-gloss md:overflow-x-auto">
      <table className="rtable w-full text-start text-[0.95rem]">
        <thead className="border-b border-line bg-wash/60 text-sm text-ink-soft">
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
    <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pages">
      <span className="text-muted">Page {page} of {pages} · {total} records</span>
      <span className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className={btn2Cls}>Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className={btn2Cls}>Next</Link>}
      </span>
    </nav>
  );
}

export const rs = (n: number | string | null | undefined) => `Rs. ${Number(n ?? 0).toLocaleString("en-PK")}`;
export const dmy = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("-") : "—");
