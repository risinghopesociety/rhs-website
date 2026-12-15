import { issuePayment } from "../voucher-actions";
import { Card, Flash, H1, Label, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { LiveSearch } from "@/components/admin/LiveSearch";
import { VoucherList } from "@/components/admin/VoucherList";
import { PBtn } from "@/components/Busy";
import { requireModule } from "@/lib/admin/auth";
import { safeTerm } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { VOUCHER_COLS, caseLabels, loadRefs, type Voucher } from "@/lib/vouchers";

export default async function CharityFundIssue({ searchParams }: { searchParams: Promise<{ q?: string; case?: string; ok?: string; error?: string }> }) {
  await requireModule("cashbook");
  const sp = await searchParams;
  const q = safeTerm(sp.q ?? "");
  const db = await createClient();
  const [{ accounts, accName, headName }, cases, recent] = await Promise.all([
    loadRefs(db, false),
    db.from("grant_requests").select("id, crn, name, help_type, amount_approved, amount_required").eq("decision", "Approved").neq("status", "Closed").order("created_at", { ascending: false }).limit(300),
    (() => {
      let r = db.from("vouchers").select(VOUCHER_COLS).eq("kind", "payment").eq("purpose", "charity").order("voucher_date", { ascending: false }).order("created_at", { ascending: false }).limit(q ? 50 : 15);
      if (q) r = r.or(`voucher_no.ilike.%${q}%,party.ilike.%${q}%,details.ilike.%${q}%`);
      return r;
    })(),
  ]);
  const ids = (cases.data ?? []).map((c) => c.id);
  const spent = new Map<string, number>();
  if (ids.length) for (const r of (await db.from("case_costs").select("grant_id, debit, credit").in("grant_id", ids).limit(5000)).data ?? []) spent.set(r.grant_id, (spent.get(r.grant_id) ?? 0) + Number(r.debit) - Number(r.credit));
  const rows = (recent.data ?? []) as Voucher[];
  const caseMap = await caseLabels(db, rows);
  const active = accounts.filter((a) => a.is_active);

  return (
    <>
      <H1 sub="Give money to an approved case. A payment voucher is issued and the amount goes to the case cost ledger.">Charity Fund Issue</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="mb-8">
        <h2 className="text-xl font-bold">New payment voucher</h2>
        {!cases.data?.length ? <p className="mt-3 text-muted">No case is under process. Approve a case in Charity help first.</p> : (
          <form action={issuePayment} className="mt-4 grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="back" value="issue" />
            <div className="sm:col-span-2">
              <Label htmlFor="grant">Case that receives the fund</Label>
              <select id="grant" name="grant" required defaultValue={sp.case ?? ""} className={inputCls}>
                <option value="" disabled>Select a case…</option>
                {cases.data.map((c) => {
                  const left = Number(c.amount_approved ?? c.amount_required) - (spent.get(c.id) ?? 0);
                  return <option key={c.id} value={c.id}>{c.crn} · {c.name} · {c.help_type} · given {rs(spent.get(c.id) ?? 0)} · approved {rs(c.amount_approved ?? c.amount_required)}{left < 0 ? " (over)" : ""}</option>;
                })}
              </select>
            </div>
            <div className="sm:col-span-2"><Label htmlFor="details">What is this payment for?</Label><input id="details" name="details" required minLength={2} maxLength={200} placeholder="e.g. Hospital bill, ration, school fee" className={inputCls} /></div>
            <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
            <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={todayKarachi()} max={todayKarachi()} className={inputCls} /></div>
            <div><Label htmlFor="account">Paid from</Label><select id="account" name="account" className={inputCls}>{active.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div><Label htmlFor="party">Paid to (optional)</Label><input id="party" name="party" maxLength={120} placeholder="Defaults to the applicant" className={inputCls} /></div>
            <div className="sm:col-span-2"><PBtn className={`${btnCls} w-full sm:w-auto`}>Issue voucher</PBtn></div>
          </form>
        )}
        <p className="mt-3 text-sm text-muted">A saved voucher cannot be edited or deleted. To correct it, ask the super admin from the voucher page.</p>
      </Card>

      <h2 className="mb-3 !text-xl !font-semibold">{q ? "Search result" : "Latest payment vouchers"}</h2>
      <LiveSearch label="Search by voucher no., name or details…" />
      <VoucherList rows={rows} accName={accName} headName={headName} cases={caseMap} empty="No payment voucher found." />
      <p className="mt-3 text-xs text-muted">Date format on this page: dd-mm-yyyy · today is {dmy(todayKarachi())}.</p>
    </>
  );
}
