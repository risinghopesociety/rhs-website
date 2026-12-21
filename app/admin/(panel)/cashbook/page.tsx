import Link from "next/link";
import { addCashEntry } from "./actions";
import { Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { cashLines, type CashEntry } from "@/lib/case-ledger";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";
import { loadRefs } from "@/lib/vouchers";

export const metadata = { title: "Finance Management" };

const shift = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export default async function Cashbook({ searchParams }: { searchParams: Promise<{ m?: string; a?: string; ok?: string; error?: string }> }) {
  const staff = await requireModule("cashbook");
  const sp = await searchParams;
  const thisMonth = todayKarachi().slice(0, 7);
  // The cash book opens only when a month is chosen, so nothing heavy loads with the page.
  const isOpen = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m ?? "");
  const ym = isOpen ? sp.m! : thisMonth;
  const next = shift(ym, 1);
  const acc = /^[0-9a-f-]{36}$/i.test(sp.a ?? "") ? sp.a! : "";
  const aq = acc ? `&a=${acc}` : "";

  const db = await createClient();
  const [{ data: sum }, { data: rows }, { data: opening }] = !isOpen ? [{ data: null }, { data: null }, { data: null }] : await Promise.all([
    db.rpc("cash_summary", { p_month_start: `${ym}-01` }),
    (() => {
      const q = db.from("cash_entries").select("id, entry_type, entry_date, source, amount, note, voucher_id").gte("entry_date", `${ym}-01`).lt("entry_date", `${next}-01`).order("entry_date", { ascending: true }).order("created_at", { ascending: true }).limit(1000);
      return acc ? q.eq("account_id", acc) : q;
    })(),
    acc ? db.rpc("cash_opening_acc", { p_before: `${ym}-01`, p_acc: acc }) : db.rpc("cash_opening", { p_before: `${ym}-01` }),
  ]);
  const { accounts } = await loadRefs(db, false);
  const { data: bal } = await db.rpc("account_balances");
  const voucherOf = new Map(((rows ?? []) as { id: string; voucher_id: string | null }[]).map((r) => [r.id, r.voucher_id]));
  const { count: waitingReqs } = staff.role === "super_admin" ? await db.from("voucher_requests").select("id", { count: "exact", head: true }).eq("status", "Pending") : { count: 0 };
  const s = (sum as { month_in: number; month_out: number; total_in: number; total_out: number }[] | null)?.[0] ?? { month_in: 0, month_out: 0, total_in: 0, total_out: 0 };
  const book = cashLines(Number(opening ?? 0), (rows ?? []) as CashEntry[]);
  const label = new Date(`${ym}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  const tile = (name: string, v: number, tone?: "in" | "out") => (
    <div className="rounded-2xl border border-line bg-surface card-flat p-4 sm:p-5">
      <p className="text-sm text-muted">{name}</p>
      <p className={`mt-1 break-words font-display text-2xl font-semibold sm:text-3xl ${tone === "in" ? "text-ok-deep" : tone === "out" ? "text-danger" : "text-ink"}`}>{rs(v)}</p>
    </div>
  );

  return (
    <>
      <H1 sub="Every voucher you save is written here by itself. Nothing is ever erased.">Finance Management</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <section aria-label="Account balances" className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {((bal ?? []) as { id: string; name: string; kind: string; is_active: boolean; balance: number }[]).filter((b) => b.is_active || Number(b.balance) !== 0).map((b) => (
          <Link key={b.id} href={`/admin/cashbook?m=${ym}&a=${b.id}`} className="card-flat rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
            <p className="text-sm text-muted">{b.name}</p><p className="mt-1 break-words font-display text-2xl font-semibold text-ink">{rs(Number(b.balance))}</p>
          </Link>
        ))}
      </section>
      <div className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Link href="/admin/donations" className={btn2Cls}>Credit Voucher</Link>
        <Link href="/admin/cashbook/issue" className={btn2Cls}>Money Out</Link>
        <Link href="/admin/cashbook/transfer" className={btn2Cls}>Move Money</Link>
        <Link href="/admin/cashbook/expenses" className={btn2Cls}>Office expenses</Link>
        {staff.role === "super_admin" && <Link href="/admin/cashbook/requests" className={btn2Cls}>Voucher requests{(waitingReqs ?? 0) > 0 && ` (${waitingReqs})`}</Link>}
      </div>

      <Card className="mb-6">
        <h2 className="text-xl font-bold">Open the account book</h2>
        <form action="/admin/cashbook" className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56"><Label htmlFor="m">Month</Label><input id="m" name="m" type="month" required defaultValue={ym} max={thisMonth} className={inputCls} /></div>
          <div className="sm:w-64"><Label htmlFor="a">Account</Label><select id="a" name="a" defaultValue={acc} className={inputCls}><option value="">All accounts</option>{accounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <PBtn className={`${btnCls} w-full sm:w-auto`}>Open account book</PBtn>
          {isOpen && <Link href="/admin/cashbook" className={`${btn2Cls} w-full sm:w-auto`}>Close</Link>}
        </form>
        {!isOpen && <p className="mt-3 text-sm text-muted">Pick a month and press Open. Only that month is loaded.</p>}
      </Card>

      {isOpen && (<>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href={`/admin/cashbook?m=${shift(ym, -1)}${aq}`} className={btn2Cls}>← Earlier</Link>
        <span className="min-w-36 text-center text-xl font-semibold text-ink">{label}</span>
        {ym < thisMonth ? <Link href={`/admin/cashbook?m=${next}${aq}`} className={btn2Cls}>Later →</Link> : <span className="px-6 text-muted">This month</span>}
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tile("Money in this month", Number(s.month_in), "in")}
        {tile("Money out this month", Number(s.month_out), "out")}
        {tile("Change this month", Number(s.month_in) - Number(s.month_out))}
        {tile("Balance, all time", Number(s.total_in) - Number(s.total_out))}
      </div>
      </>)}

      {(
        <details className="mb-8 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <summary className="cursor-pointer text-lg font-semibold text-ink">Other entry without a voucher (rare)</summary>
          <form action={addCashEntry} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <input type="hidden" name="m" value={isOpen ? ym : ""} />
            <div><Label htmlFor="entry_type">Type</Label><select id="entry_type" name="entry_type" className={inputCls}><option value="Outflow">Money out (Credit)</option><option value="Inflow">Money in (Debit)</option></select></div>
            <div><Label htmlFor="entry_date">Date</Label><input id="entry_date" name="entry_date" type="date" required defaultValue={todayKarachi()} max={todayKarachi()} className={inputCls} /></div>
            <div className="lg:col-span-2"><Label htmlFor="source">Description</Label><input id="source" name="source" required placeholder="e.g. Ration for 20 families" className={inputCls} /></div>
            <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
            <div className="sm:col-span-2 lg:col-span-4"><Label htmlFor="note">Note (optional)</Label><input id="note" name="note" className={inputCls} /></div>
            <div className="self-end"><PBtn className={btnCls}>Save entry</PBtn></div>
          </form>
        </details>
      )}

      {isOpen && (<>
      <p className="mb-3 text-sm text-muted">Debit is money in (donations, refunds). Credit is money out (case costs and other spending). Balance runs on line by line.</p>
      <Table head={["Date", "Details", "Debit (in)", "Credit (out)", "Balance"]} empty={undefined}>
        <tr className="bg-wash"><Td className="font-medium">Opening</Td><Td className="text-muted">Balance brought forward</Td><Td>—</Td><Td>—</Td><Td className="whitespace-nowrap font-semibold">{rs(Number(opening ?? 0))}</Td></tr>
        {book.lines.map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap">{dmy(r.date)}</Td>
            <Td className="break-words"><span className="min-w-0">{voucherOf.get(r.id) ? <Link href={`/admin/cashbook/voucher/${voucherOf.get(r.id)}`} className="text-green hover:underline">{r.details}</Link> : r.details}{r.note && <span className="block text-sm text-muted">{r.note}</span>}</span></Td>
            <Td className="whitespace-nowrap font-medium text-ok-deep">{r.debit ? rs(r.debit) : "—"}</Td>
            <Td className="whitespace-nowrap font-medium text-danger">{r.credit ? rs(r.credit) : "—"}</Td>
            <Td className="whitespace-nowrap font-semibold">{rs(r.balance)}</Td>
          </tr>
        ))}
        <tr className="bg-wash font-semibold"><Td>Closing</Td><Td className="text-muted">{book.lines.length ? "" : "No entries in this month."}</Td><Td className="whitespace-nowrap">{rs(book.debit)}</Td><Td className="whitespace-nowrap">{rs(book.credit)}</Td><Td className="whitespace-nowrap">{rs(book.closing)}</Td></tr>
      </Table>
      </>)}
    </>
  );
}
