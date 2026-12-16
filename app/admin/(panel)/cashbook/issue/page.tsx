import { issueDebit } from "../voucher-actions";
import { Flash, H1, Label, inputCls, rs } from "@/components/admin/ui";
import { LineGrid } from "@/components/admin/LineGrid";
import { LiveSearch } from "@/components/admin/LiveSearch";
import { VoucherList } from "@/components/admin/VoucherList";
import { VoucherDetail } from "@/components/admin/VoucherDetail";
import { VoucherShell } from "@/components/admin/VoucherShell";
import { requireModule } from "@/lib/admin/auth";
import { safeTerm } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { VOUCHER_COLS, caseLabels, loadRefs, nextVoucherNo, type Voucher } from "@/lib/vouchers";

export default async function DebitVoucher({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string; ok?: string; error?: string; v?: string }> }) {
  await requireModule("cashbook");
  const sp = await searchParams;
  if (sp.v && /^[0-9a-f-]{36}$/i.test(sp.v)) return <VoucherDetail id={sp.v} ok={sp.ok} error={sp.error} />;
  const q = safeTerm(sp.q ?? "");
  const db = await createClient();
  const [{ accounts, accName, headName, heads }, cases, recent, no, bal] = await Promise.all([
    loadRefs(db),
    db.from("grant_requests").select("id, crn, name, help_type, amount_approved, amount_required").eq("decision", "Approved").neq("status", "Closed").order("created_at", { ascending: false }).limit(300),
    (() => {
      let r = db.from("vouchers").select(VOUCHER_COLS).eq("kind", "payment").order("voucher_date", { ascending: false }).order("created_at", { ascending: false }).limit(q ? 50 : 12);
      if (q) r = r.or(`voucher_no.ilike.%${q}%,party.ilike.%${q}%,details.ilike.%${q}%`);
      return r;
    })(),
    nextVoucherNo(db, "PV"),
    db.rpc("account_balances"),
  ]);
  const ids = (cases.data ?? []).map((c) => c.id);
  const spent = new Map<string, number>();
  if (ids.length) for (const r of (await db.from("case_costs").select("grant_id, debit, credit").in("grant_id", ids).limit(5000)).data ?? []) spent.set(r.grant_id, (spent.get(r.grant_id) ?? 0) + Number(r.debit) - Number(r.credit));
  const rows = (recent.data ?? []) as Voucher[];
  const caseMap = await caseLabels(db, rows);
  const active = accounts.filter((a) => a.is_active);
  const balances = new Map<string, number>(((bal.data ?? []) as { id: string; balance: number }[]).map((b) => [b.id, Number(b.balance)]));
  const mainCash = balances.get(accounts.find((a) => a.is_default)?.id ?? "") ?? 0;
  const caseOpts = (cases.data ?? []).map((c) => ({ id: c.id, label: `${c.crn} · ${c.name} · ${c.help_type} · given ${rs(spent.get(c.id) ?? 0)} of ${rs(c.amount_approved ?? c.amount_required)}` }));
  const headOpts = heads.filter((h) => h.is_active).map((h) => ({ id: h.id, label: h.name }));

  return (
    <>
      <H1 sub="Money going out: charity fund issued to approved cases and administrative expenses. One voucher can carry several lines.">Debit Voucher</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <VoucherShell title="Debit Voucher" subtitle="Charity Fund Issue · Admin expense" action={issueDebit} voucherNo={no} date={todayKarachi()} maxDate={todayKarachi()}
        cashLabel="Cash in hand" cash={mainCash} openPrefix="PV" closeHref="/admin/cashbook" printHref={rows[0] ? `/admin/cashbook/voucher/${rows[0].id}/pdf` : null} saveLabel="Save voucher">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="account">Paid from (account)</Label><select id="account" name="account" className={inputCls}>{active.map((a) => <option key={a.id} value={a.id}>{a.name} · {rs(balances.get(a.id) ?? 0)}</option>)}</select></div>
          <div><Label htmlFor="party">Paid to (optional)</Label><input id="party" name="party" maxLength={120} placeholder="Name on the voucher" className={inputCls} /></div>
          <div className="sm:col-span-2"><Label htmlFor="details">Voucher narration (optional, for several lines)</Label><input id="details" name="details" maxLength={200} className={inputCls} /></div>
        </div>
        <LineGrid cases={caseOpts} heads={headOpts} initialKind={sp.kind === "expense" ? "head" : "grant"} />
        <p className="text-sm text-muted">A saved voucher cannot be edited or deleted. To correct it, ask the super admin from the voucher page.</p>
      </VoucherShell>

      <h2 className="mb-3 !text-xl !font-semibold">{q ? "Search result" : "Latest debit vouchers"}</h2>
      <LiveSearch label="Search by voucher no., name or narration…" />
      <VoucherList rows={rows} accName={accName} headName={headName} cases={caseMap} empty="No debit voucher found." />
    </>
  );
}
