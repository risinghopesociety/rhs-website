import Link from "next/link";
import { addHead, issuePayment, toggleActive } from "../voucher-actions";
import { Badge, Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { VoucherList } from "@/components/admin/VoucherList";
import { PBtn } from "@/components/Busy";
import { requireModule } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { VOUCHER_COLS, loadRefs, type Voucher } from "@/lib/vouchers";

const shift = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export default async function AdminExpenses({ searchParams }: { searchParams: Promise<{ m?: string; head?: string; ok?: string; error?: string }> }) {
  const staff = await requireModule("cashbook");
  const sp = await searchParams;
  const thisMonth = todayKarachi().slice(0, 7);
  const isOpen = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m ?? "");
  const ym = isOpen ? sp.m! : thisMonth;
  const headId = /^[0-9a-f-]{36}$/i.test(sp.head ?? "") ? sp.head! : "";
  const db = await createClient();
  const { accounts, heads, accName, headName } = await loadRefs(db);
  const activeHeads = heads.filter((h) => h.is_active), activeAcc = accounts.filter((a) => a.is_active);

  // The ledger opens only when a month is chosen.
  let ledger: Voucher[] = [];
  if (isOpen) {
    let q = db.from("vouchers").select(VOUCHER_COLS).eq("kind", "payment").eq("purpose", "expense").eq("status", "Active")
      .gte("voucher_date", `${ym}-01`).lt("voucher_date", `${shift(ym, 1)}-01`).order("voucher_date").order("created_at").limit(2000);
    if (headId) q = q.eq("head_id", headId);
    ledger = ((await q).data ?? []) as Voucher[];
  }
  const total = ledger.reduce((s, v) => s + Number(v.amount), 0);
  const byHead = new Map<string, { n: number; sum: number }>();
  for (const v of ledger) { const k = v.head_id ?? ""; const x = byHead.get(k) ?? { n: 0, sum: 0 }; x.n++; x.sum += Number(v.amount); byHead.set(k, x); }
  const recent = ((await db.from("vouchers").select(VOUCHER_COLS).eq("kind", "payment").eq("purpose", "expense").order("voucher_date", { ascending: false }).order("created_at", { ascending: false }).limit(10)).data ?? []) as Voucher[];
  const label = new Date(`${ym}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  let run = 0;

  return (
    <>
      <H1 sub="Office and running costs of the organisation, kept head by head. Every expense is paid from the cash book with a payment voucher.">Admin expenses</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <Card className="mb-6">
        <h2 className="text-xl font-bold">New expense voucher</h2>
        <form action={issuePayment} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="back" value="expenses" />
          <div><Label htmlFor="head">Expense head</Label><select id="head" name="head" required defaultValue="" className={inputCls}><option value="" disabled>Select a head…</option>{activeHeads.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></div>
          <div><Label htmlFor="account">Paid from</Label><select id="account" name="account" className={inputCls}>{activeAcc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div className="sm:col-span-2"><Label htmlFor="details">Details</Label><input id="details" name="details" required minLength={2} maxLength={200} placeholder="e.g. Rickshaw fare to the hospital, printer paper" className={inputCls} /></div>
          <div><Label htmlFor="party">Paid to (optional)</Label><input id="party" name="party" maxLength={120} className={inputCls} /></div>
          <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
          <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={todayKarachi()} max={todayKarachi()} className={inputCls} /></div>
          <div className="self-end"><PBtn className={`${btnCls} w-full sm:w-auto`}>Issue voucher</PBtn></div>
        </form>
      </Card>

      <Card className="mb-6">
        <h2 className="text-xl font-bold">Expense ledger</h2>
        <form action="/admin/cashbook/expenses" className="mt-3 grid gap-3 sm:grid-cols-3 sm:items-end">
          <div><Label htmlFor="m">Month</Label><input id="m" name="m" type="month" required defaultValue={ym} max={thisMonth} className={inputCls} /></div>
          <div><Label htmlFor="headf">Head</Label><select id="headf" name="head" defaultValue={headId} className={inputCls}><option value="">All heads</option>{heads.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></div>
          <div className="flex gap-2"><PBtn className={`${btnCls} flex-1 sm:flex-none`}>Open ledger</PBtn>{isOpen && <Link href="/admin/cashbook/expenses" className={`${btn2Cls} flex-1 sm:flex-none`}>Close</Link>}</div>
        </form>
        {!isOpen && <p className="mt-3 text-sm text-muted">Pick a month (and a head) and press Open.</p>}
      </Card>

      {isOpen && (<>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Link href={`/admin/cashbook/expenses?m=${shift(ym, -1)}${headId ? `&head=${headId}` : ""}`} className={btn2Cls}>← Earlier</Link>
          <span className="min-w-36 text-center text-xl font-semibold text-ink">{label}</span>
          {ym < thisMonth ? <Link href={`/admin/cashbook/expenses?m=${shift(ym, 1)}${headId ? `&head=${headId}` : ""}`} className={btn2Cls}>Later →</Link> : <span className="px-6 text-muted">This month</span>}
        </div>
        <div className="card-flat mb-6 rounded-2xl border border-line bg-surface p-4 sm:p-5"><p className="text-sm text-muted">Total expenses {headId ? `· ${headName.get(headId)}` : "· all heads"}</p><p className="mt-1 break-words font-display text-3xl font-semibold text-danger">{rs(total)}</p></div>

        {!headId && (
          <section className="mb-6">
            <h3 className="mb-2 text-lg font-semibold text-ink">By head</h3>
            <Table head={["Head", "Vouchers", "Amount"]} empty={byHead.size ? undefined : "No expense in this month."}>
              {[...byHead.entries()].sort((a, b) => b[1].sum - a[1].sum).map(([k, x]) => (
                <tr key={k}><Td><Link href={`/admin/cashbook/expenses?m=${ym}&head=${k}`} className="text-green hover:underline">{headName.get(k) ?? "—"}</Link></Td><Td>{x.n}</Td><Td className="whitespace-nowrap font-medium">{rs(x.sum)}</Td></tr>
              ))}
              {byHead.size > 0 && <tr className="bg-wash font-semibold"><Td>Total</Td><Td>{ledger.length}</Td><Td className="whitespace-nowrap">{rs(total)}</Td></tr>}
            </Table>
          </section>
        )}

        <h3 className="mb-2 text-lg font-semibold text-ink">Ledger</h3>
        <Table head={["Date", "Voucher", ...(headId ? [] : ["Head"]), "Details", "Amount", "Total"]} empty={ledger.length ? undefined : "No expense in this month."}>
          {ledger.map((v) => { run += Number(v.amount); return (
            <tr key={v.id}>
              <Td className="whitespace-nowrap">{dmy(v.voucher_date)}</Td>
              <Td className="whitespace-nowrap"><Link href={`/admin/cashbook/voucher/${v.id}`} className="text-green hover:underline" dir="ltr">{v.voucher_no}</Link></Td>
              {!headId && <Td>{headName.get(v.head_id ?? "") ?? "—"}</Td>}
              <Td className="break-words">{[v.party, v.details, accName.get(v.account_id)].filter(Boolean).join(" · ")}</Td>
              <Td className="whitespace-nowrap font-medium">{rs(v.amount)}</Td>
              <Td className="whitespace-nowrap font-semibold">{rs(run)}</Td>
            </tr>); })}
        </Table>
        <p className="mt-2 text-sm text-muted">Cancelled vouchers are not counted.</p>
      </>)}

      <h2 className="mb-3 mt-8 !text-xl !font-semibold">Latest expense vouchers</h2>
      <VoucherList rows={recent} accName={accName} headName={headName} cases={new Map()} empty="No expense voucher yet." />

      <details className="mt-8 rounded-2xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-lg font-semibold text-ink">Expense heads ({heads.length})</summary>
        <form action={addHead} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-80"><Label htmlFor="hname">New head</Label><input id="hname" name="name" required minLength={2} maxLength={60} placeholder="e.g. Medical camp supplies" className={inputCls} /></div>
          <PBtn className={`${btn2Cls} w-full sm:w-auto`}>Add head</PBtn>
        </form>
        <ul className="mt-4 divide-y divide-line">
          {heads.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className={`min-w-0 break-words ${h.is_active ? "text-ink" : "text-muted line-through"}`}>{h.name}</span>
              {staff.role === "super_admin" ? (
                <form action={toggleActive}><input type="hidden" name="table" value="expense_heads" /><input type="hidden" name="id" value={h.id} /><input type="hidden" name="on" value={h.is_active ? "0" : "1"} />
                  <ConfirmButton message={h.is_active ? `Switch off "${h.name}"? Old vouchers stay.` : `Switch on "${h.name}"?`} className="min-h-9 shrink-0 text-sm font-medium text-green underline">{h.is_active ? "Switch off" : "Switch on"}</ConfirmButton></form>
              ) : !h.is_active && <Badge value="Closed" />}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
