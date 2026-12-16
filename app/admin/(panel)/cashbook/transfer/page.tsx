import { addAccount, issueTransfer, toggleActive } from "../voucher-actions";
import { Badge, Flash, H1, Label, btn2Cls, inputCls, rs } from "@/components/admin/ui";
import { VoucherDetail } from "@/components/admin/VoucherDetail";
import { VoucherShell } from "@/components/admin/VoucherShell";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { LiveSearch } from "@/components/admin/LiveSearch";
import { VoucherList } from "@/components/admin/VoucherList";
import { PBtn } from "@/components/Busy";
import { requireModule } from "@/lib/admin/auth";
import { safeTerm } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { VOUCHER_COLS, loadRefs, nextVoucherNo, type Voucher } from "@/lib/vouchers";

export default async function CharityTransfer({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string; v?: string }> }) {
  const staff = await requireModule("cashbook");
  const sp = await searchParams;
  if (sp.v && /^[0-9a-f-]{36}$/i.test(sp.v)) return <VoucherDetail id={sp.v} ok={sp.ok} error={sp.error} />;
  const q = safeTerm(sp.q ?? "");
  const db = await createClient();
  const [{ accName, headName, accounts }, bal, recent, no] = await Promise.all([
    loadRefs(db, false),
    db.rpc("account_balances"),
    (() => {
      let r = db.from("vouchers").select(VOUCHER_COLS).eq("kind", "transfer").order("voucher_date", { ascending: false }).order("created_at", { ascending: false }).limit(q ? 50 : 15);
      if (q) r = r.or(`voucher_no.ilike.%${q}%,party.ilike.%${q}%,details.ilike.%${q}%`);
      return r;
    })(),
    nextVoucherNo(db, "TV"),
  ]);
  const last = ((recent.data ?? []) as Voucher[])[0]?.id ?? null;
  const balances = new Map<string, number>(((bal.data ?? []) as { id: string; balance: number }[]).map((b) => [b.id, Number(b.balance)]));
  const active = accounts.filter((a) => a.is_active);
  const isSuper = staff.role === "super_admin";

  return (
    <>
      <H1 sub="Move charity money from one of your accounts to another, for example cash in hand to the bank. This is not money in or out of the organisation.">Journal Voucher</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <section aria-label="Accounts" className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {accounts.map((a) => (
          <div key={a.id} className={`card-flat rounded-2xl border border-line bg-surface p-4 ${a.is_active ? "" : "opacity-60"}`}>
            <p className="flex items-center justify-between gap-2 text-sm text-muted"><span className="min-w-0 break-words">{a.name} · {a.kind}</span>{!a.is_active && <Badge value="Closed" />}</p>
            <p className="mt-1 break-words font-display text-2xl font-semibold text-ink">{rs(balances.get(a.id) ?? 0)}</p>
            {isSuper && !a.is_default && (
              <form action={toggleActive} className="mt-2">
                <input type="hidden" name="table" value="fund_accounts" /><input type="hidden" name="id" value={a.id} /><input type="hidden" name="on" value={a.is_active ? "0" : "1"} />
                <ConfirmButton message={a.is_active ? `Switch off ${a.name}?` : `Switch on ${a.name}?`} className="min-h-9 text-sm font-medium text-green underline">{a.is_active ? "Switch off" : "Switch on"}</ConfirmButton>
              </form>
            )}
          </div>
        ))}
      </section>

      {active.length < 2 ? <p className="mb-6 rounded-2xl border border-line bg-surface p-4 text-muted">You need two accounts to make a journal voucher. Add one below, for example your bank account.</p> : (
        <VoucherShell title="Journal Voucher" subtitle="Charity Transfer between your own accounts" action={issueTransfer} voucherNo={no} date={todayKarachi()} maxDate={todayKarachi()}
          cashLabel="Cash in hand" cash={balances.get(accounts.find((a) => a.is_default)?.id ?? "") ?? 0} openPrefix="TV" closeHref="/admin/cashbook"
          printHref={last ? `/admin/cashbook/voucher/${last}/pdf` : null} notes={false} saveLabel="Save voucher">
          <div className="overflow-hidden rounded-xl border border-line">
            <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-line bg-wash px-4 py-2 text-sm font-medium text-muted"><span>A/c</span><span>Dr / Cr</span></div>
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <div><Label htmlFor="to">To account <span className="font-normal text-muted">(Debit, receives)</span></Label><select id="to" name="to" defaultValue={active[1]?.id} className={inputCls}>{active.map((a) => <option key={a.id} value={a.id}>{a.name} ({rs(balances.get(a.id) ?? 0)})</option>)}</select></div>
              <div><Label htmlFor="from">From account <span className="font-normal text-muted">(Credit, gives)</span></Label><select id="from" name="from" className={inputCls}>{active.map((a) => <option key={a.id} value={a.id}>{a.name} ({rs(balances.get(a.id) ?? 0)})</option>)}</select></div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2"><Label htmlFor="details">Narration</Label><input id="details" name="details" required minLength={2} maxLength={200} placeholder="e.g. Deposited in the bank" className={inputCls} /></div>
            <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
          </div>
        </VoucherShell>
      )}

      <details className="mb-8 rounded-2xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-lg font-semibold text-ink">Add an account</summary>
        <form action={addAccount} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2"><Label htmlFor="name">Account name</Label><input id="name" name="name" required minLength={2} maxLength={60} placeholder="e.g. HBL Khairpur, JazzCash" className={inputCls} /></div>
          <div><Label htmlFor="kind">Type</Label><select id="kind" name="kind" className={inputCls}><option value="bank">Bank</option><option value="wallet">Mobile wallet</option><option value="cash">Cash</option></select></div>
          <div className="sm:col-span-3"><PBtn className={`${btn2Cls} w-full sm:w-auto`}>Add account</PBtn></div>
        </form>
        <p className="mt-3 text-sm text-muted">A new account starts at zero. Put money in it with a transfer.</p>
      </details>

      <h2 className="mb-3 !text-xl !font-semibold">{q ? "Search result" : "Latest journal vouchers"}</h2>
      <LiveSearch label="Search by voucher no. or reason…" />
      <VoucherList rows={(recent.data ?? []) as Voucher[]} accName={accName} headName={headName} cases={new Map()} empty="No transfer yet." />
    </>
  );
}
