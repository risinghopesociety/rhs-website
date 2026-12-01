/* Shared by the browser (input masks) and the server (validation). No server-only code here. */

export const digits = (s: string) => s.replace(/\D/g, "");

/** 3520112345671 → 35201-1234567-1 (while typing, adds hyphens as needed) */
export function formatCnic(raw: string): string {
  const d = digits(raw).slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}
export const CNIC_RE = /^\d{5}-\d{7}-\d$/;

/** 03001234567 → 0300-1234567 */
export function formatMobile(raw: string): string {
  const d = digits(raw).slice(0, 11);
  return d.length <= 4 ? d : `${d.slice(0, 4)}-${d.slice(4)}`;
}
export const MOBILE_RE = /^03\d{2}-\d{7}$/;

/** 01012000 → 01-01-2000 */
export function formatDob(raw: string): string {
  const d = digits(raw).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}-${d.slice(2)}`;
  return `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`;
}

/** "dd-mm-yyyy" → "yyyy-mm-dd", or null when it is not a real calendar date, is in the future, or is implausibly old. */
export function dobToIso(dmy: string, today: string = todayKarachi()): string | null {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dmy);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  if (iso > today) return null;
  if (y < Number(today.slice(0, 4)) - 120) return null;
  return iso;
}

/** "yyyy-mm-dd" → "dd-mm-yyyy" */
export function isoToDmy(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}-${m}-${y}`;
}

/** Today's date in Pakistan time as yyyy-mm-dd. */
export function todayKarachi(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A member is valid THROUGH valid_upto (inclusive). An "Active" member whose date has passed is really "Expired". */
export function effectiveStatus(status: string, validUpto: string | null | undefined, today: string = todayKarachi()): string {
  return status.toLowerCase() === "active" && !!validUpto && validUpto < today ? "Expired" : status;
}
