import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Voucher = {
  id: string; voucher_no: string; kind: "receipt" | "payment" | "transfer"; purpose: string; voucher_date: string;
  account_id: string; to_account_id: string | null; amount: number | string; party: string; details: string;
  grant_id: string | null; head_id: string | null; donation_id: string | null; status: "Active" | "Cancelled";
  cancel_reason: string; created_at: string; created_by?: string | null;
  narration_ur?: string; notes?: Record<string, number> | null;
};
export type VLine = { id: string; voucher_id: string; line_no: number; grant_id: string | null; head_id: string | null; narration: string; amount: number | string };
export const VOUCHER_COLS = "id, voucher_no, kind, purpose, voucher_date, account_id, to_account_id, amount, party, details, grant_id, head_id, donation_id, status, cancel_reason, created_at, created_by, narration_ur, notes";

export const KIND_TITLE = { receipt: "Receipt voucher", payment: "Payment voucher", transfer: "Transfer voucher" } as const;
export const PURPOSE_TEXT: Record<string, string> = { donation: "Charity fund received", refund: "Case refund", charity: "Charity fund issued", mixed: "Cases and expenses", expense: "Administrative expense", "": "Transfer between accounts" };

export type Account = { id: string; name: string; kind: string; is_default: boolean; is_active: boolean };
export type Head = { id: string; name: string; is_active: boolean };

/** Accounts and expense heads, with lookup maps for lists. */
export async function loadRefs(db: SupabaseClient, withHeads = true) {
  const [a, h] = await Promise.all([
    db.from("fund_accounts").select("id, name, kind, is_default, is_active").order("is_default", { ascending: false }).order("name"),
    withHeads ? db.from("expense_heads").select("id, name, is_active").order("name") : Promise.resolve({ data: [] as Head[] }),
  ]);
  const accounts = (a.data ?? []) as Account[], heads = (h.data ?? []) as Head[];
  return { accounts, heads, accName: new Map(accounts.map((x) => [x.id, x.name])), headName: new Map(heads.map((x) => [x.id, x.name])) };
}

/** Case number + name for the cases named on a list of vouchers. */
export async function caseLabels(db: SupabaseClient, vs: { grant_id: string | null }[]) {
  const ids = [...new Set(vs.map((v) => v.grant_id).filter(Boolean))] as string[];
  const map = new Map<string, { crn: string; name: string }>();
  if (ids.length) for (const g of (await db.from("grant_requests").select("id, crn, name").in("id", ids)).data ?? []) map.set(g.id, { crn: g.crn, name: g.name });
  return map;
}

/** What the voucher is "for", in one line. */
export function voucherSubject(v: Voucher, heads: Map<string, string>, cases: Map<string, { crn: string; name: string }>) {
  if (v.grant_id) { const c = cases.get(v.grant_id); return c ? `Case ${c.crn} - ${c.name}` : "Charity case"; }
  if (v.head_id) return heads.get(v.head_id) ?? "Expense";
  return PURPOSE_TEXT[v.purpose] ?? "";
}

/** Friendly text for an error raised by one of the voucher functions in the database. */
export function dbMessage(e: { code?: string; message?: string } | null | undefined, fallback: string): string {
  return e?.code === "P0001" && e.message ? `${e.message.charAt(0).toUpperCase()}${e.message.slice(1)}.` : fallback;
}

/** The number the next voucher of this kind will most likely get (shown on the form; the database assigns the real one). */
export async function nextVoucherNo(db: SupabaseClient, prefix: "PV" | "RV" | "TV") {
  const { data } = await db.from("vouchers").select("voucher_no").like("voucher_no", `${prefix}-%`).order("voucher_no", { ascending: false }).limit(1).maybeSingle();
  const n = data ? parseInt(String(data.voucher_no).split("-")[1], 10) || 0 : 0;
  return `${prefix}-${String(n + 1).padStart(6, "0")}`;
}

export async function loadLines(db: SupabaseClient, voucherId: string): Promise<VLine[]> {
  return ((await db.from("voucher_lines").select("id, voucher_id, line_no, grant_id, head_id, narration, amount").eq("voucher_id", voucherId).order("line_no")).data ?? []) as VLine[];
}
