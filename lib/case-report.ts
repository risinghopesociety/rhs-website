import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { OPTIONS } from "./forms-i18n";
import { dmyKarachi, maskCnicPublic, withTotals, type CostLine } from "./case-ledger";
import type { Bi } from "./i18n";

export type CaseReport = {
  workId: string;
  beneficiary: { name: string; cnic: string; helpType: Bi };
  appliedOn: string;
  assignedOn: string;
  completedOn: string;
  assignedTo: string;
  assignedContact: string;
  verificationStatus: string;
  verificationNote: string;
  amountApproved: number | null;
  /** null unless staff ticked "Show cost ledger". */
  ledger: { lines: CostLine[]; debit: number; credit: number; total: number } | null;
};

/**
 * The public face of a finished case. Only the fields listed here ever leave the server, and only for a case that staff
 * switched "on air". The CNIC is masked. Uses the service key because the case tables are private.
 */
export async function loadCaseReport(grantId: string, workId: string): Promise<CaseReport | null> {
  const db = createAdminClient();
  if (!db || !/^[0-9a-f-]{36}$/i.test(grantId)) return null;
  const { data: g } = await db.from("grant_requests")
    .select("id, name, cnic, help_type, created_at, assigned_at, completed_at, assigned_to, assigned_contact, verification_status, verification_note, amount_approved, status, decision, on_air, show_ledger")
    .eq("id", grantId).maybeSingle();
  if (!g || !g.on_air || g.status !== "Closed" || g.decision !== "Approved") return null;

  let ledger: CaseReport["ledger"] = null;
  if (g.show_ledger) {
    const { data } = await db.from("case_costs").select("cost_date, details, debit, credit").eq("grant_id", grantId).order("cost_date").order("created_at").limit(2000);
    ledger = withTotals((data ?? []).map((r) => ({ date: r.cost_date, details: r.details, debit: Number(r.debit), credit: Number(r.credit) })));
  }
  const help = OPTIONS.help.find((o) => o.value === g.help_type)?.label ?? { en: g.help_type ?? "", ur: g.help_type ?? "" };
  return {
    workId,
    beneficiary: { name: g.name, cnic: maskCnicPublic(g.cnic), helpType: { en: help.en, ur: help.ur } },
    appliedOn: dmyKarachi(g.created_at), assignedOn: dmyKarachi(g.assigned_at), completedOn: dmyKarachi(g.completed_at),
    assignedTo: g.assigned_to, assignedContact: g.assigned_contact,
    verificationStatus: g.verification_status, verificationNote: g.verification_note,
    amountApproved: g.amount_approved === null ? null : Number(g.amount_approved),
    ledger,
  };
}
