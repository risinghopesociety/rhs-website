/* Pure helpers for the case cost ledger and the cash book. Used by the admin pages, the public report and the PDF. */

/** `date` is yyyy-mm-dd so rows sort correctly. */
export type CostRow = { date: string; details: string; debit: number; credit: number };
export type CostLine = CostRow & { total: number };

/** Oldest first; Total is the running cost: Dr adds, Cr takes away. */
export function withTotals(rows: CostRow[]): { lines: CostLine[]; debit: number; credit: number; total: number } {
  const sorted = rows.map((r, i) => ({ r, i })).sort((a, b) => (a.r.date < b.r.date ? -1 : a.r.date > b.r.date ? 1 : a.i - b.i));
  let run = 0, debit = 0, credit = 0;
  const lines = sorted.map(({ r }) => {
    run = Math.round((run + r.debit - r.credit) * 100) / 100;
    debit += r.debit; credit += r.credit;
    return { ...r, total: run };
  });
  return { lines, debit: Math.round(debit * 100) / 100, credit: Math.round(credit * 100) / 100, total: run };
}

export type CashEntry = { id: string; entry_type: "Inflow" | "Outflow"; entry_date: string; source: string; amount: number | string; note?: string | null };
export type CashLine = { id: string; date: string; details: string; note: string; debit: number; credit: number; balance: number };

/** Cash book columns: money in is Debit, money out is Credit. Balance runs on from the opening balance. */
export function cashLines(opening: number, entries: CashEntry[]): { lines: CashLine[]; debit: number; credit: number; closing: number } {
  let bal = Number(opening) || 0, debit = 0, credit = 0;
  const lines = entries.map((e) => {
    const a = Number(e.amount) || 0;
    const isIn = e.entry_type === "Inflow";
    bal = Math.round((bal + (isIn ? a : -a)) * 100) / 100;
    if (isIn) debit += a; else credit += a;
    return { id: e.id, date: e.entry_date, details: e.source, note: e.note ?? "", debit: isIn ? a : 0, credit: isIn ? 0 : a, balance: bal };
  });
  return { lines, debit, credit, closing: bal };
}

/** Public privacy: first 4 and last 3 digits only, e.g. 3520******567. */
export function maskCnicPublic(cnic: string | null | undefined): string {
  const d = String(cnic ?? "").replace(/\D/g, "");
  if (d.length < 8) return d ? "*".repeat(d.length) : "-";
  return d.slice(0, 4) + "*".repeat(d.length - 7) + d.slice(-3);
}

/** yyyy-mm-dd -> dd-mm-yyyy ("-" when empty). */
export const isoDmy = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("-") : "-");

/** A timestamp as dd-mm-yyyy in Pakistan time ("" when empty). */
export function dmyKarachi(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "2-digit", month: "2-digit", year: "numeric" }).format(d).replace(/\//g, "-");
}

/** "12-12-2026, 3:05 pm" in Pakistan time. */
export function dmyTimeKarachi(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  return `${dmyKarachi(iso)}, ${time}`;
}

/** The plain words shown in a case history for each kind of event. */
export const CASE_EVENT_TEXT: Record<string, string> = {
  applied: "Application received", reported: "Field verification report received", assign: "Case assigned", verified_ok: "Verification: approved", verified_no: "Verification: rejected, case closed",
  progress: "Progress update", cost: "Cost added", refund: "Refund added", complete: "Case completed", reopen: "Case reopened",
  on_air: "Put on the website", off_air: "Taken off the website",
};
