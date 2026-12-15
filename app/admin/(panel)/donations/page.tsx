import Link from "next/link";
import { addDonation } from "./actions";
import { Card, Flash, H1, Label, Pager, Table, Td, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { MemberPicker } from "@/components/admin/MemberPicker";
import { PBtn } from "@/components/Busy";
import { VoucherShell } from "@/components/admin/VoucherShell";
import { nextVoucherNo } from "@/lib/vouchers";

const isoDate = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

export default async function DonationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; page?: string; q?: string; from?: string; to?: string; show?: string }> }) {
  await requireModule("donations");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const q = safeTerm(sp.q ?? ""), from = isoDate(sp.from), to = isoDate(sp.to);
  // The entries are not loaded with the page. They open on a button, or when you search.
  const opened = sp.show === "1" || !!q || !!from || !!to;
  let data: { id: string; member_id: string | null; donor_name: string | null; cnic: string | null; amount: number; donated_on: string; method: string | null; reference: string | null; days_added: number | null }[] = [];
  let count = 0;
  if (opened) {
    const db = await createClient();
    let query = db.from("charity_donations")
      .select("id, member_id, donor_name, cnic, amount, donated_on, method, reference, days_added", { count: "exact" })
      .order("donated_on", { ascending: false }).order("created_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    if (q) query = query.or(`donor_name.ilike.%${q}%,cnic.ilike.%${q}%,reference.ilike.%${q}%,method.ilike.%${q}%`);
    if (from) query = query.gte("donated_on", from);
    if (to) query = query.lte("donated_on", to);
    const r = await query;
    data = (r.data ?? []) as typeof data;
    count = r.count ?? 0;
  }

  const dbx = await createClient();
  const accounts = ((await dbx.from("fund_accounts").select("id, name, is_default").eq("is_active", true).order("is_default", { ascending: false }).order("name")).data ?? []) as { id: string; name: string }[];
  const no = await nextVoucherNo(dbx, "RV");
  const { data: balAll } = await dbx.rpc("account_balances");
  const mainCash = Number(((balAll ?? []) as { is_default: boolean; balance: number }[]).find((b) => b.is_default)?.balance ?? 0);
  const lastVoucher = (await dbx.from("vouchers").select("id").eq("kind", "receipt").eq("purpose", "donation").order("created_at", { ascending: false }).limit(1).maybeSingle()).data?.id ?? null;
  const vmap = new Map<string, { id: string; voucher_no: string }>();
  if (data.length) for (const v of (await dbx.from("vouchers").select("id, voucher_no, donation_id").in("donation_id", data.map((d) => d.id))).data ?? []) vmap.set(v.donation_id, v);

  return (
    <>
      <H1 sub="Charity Fund Received. Every donation issues a receipt voucher and adds an entry to the cash book.">Credit Voucher</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <VoucherShell title="Credit Voucher" subtitle="Charity Fund Received" action={addDonation} voucherNo={no} date={todayKarachi()} maxDate={todayKarachi()}
        cashLabel="Cash in hand" cash={mainCash} openPrefix="RV" closeHref="/admin/cashbook" printHref={lastVoucher ? `/admin/cashbook/voucher/${lastVoucher}/pdf` : null} saveLabel="Save and issue receipt">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 sm:col-span-2 lg:col-span-3"><MemberPicker key={sp.ok} /></div>
          <div><Label htmlFor="donor_name">Donor name (non-member only)</Label><input id="donor_name" name="donor_name" className={inputCls} /></div>
          <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
          <div><Label htmlFor="method">Method</Label><input id="method" name="method" placeholder="Bank, Cash, JazzCash…" className={inputCls} /></div>
          {accounts.length > 1 && <div><Label htmlFor="account">Received in</Label><select id="account" name="account" className={inputCls}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>}
          <div><Label htmlFor="reference">Reference / slip no.</Label><input id="reference" name="reference" className={inputCls} /></div>
          <div className="sm:col-span-2 lg:col-span-3"><Label htmlFor="note">Narration</Label><input id="note" name="note" className={inputCls} /></div>
        </div>
        <p className="text-sm text-muted">After saving a member&apos;s donation you can send the thank-you message on WhatsApp or email, or print the letter.</p>
      </VoucherShell>

      <Card className="mb-6">
        <h2 className="text-xl font-bold">Find entries</h2>
        <form action="/admin/donations" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2"><Label htmlFor="q">Name, CNIC, reference or method</Label><input id="q" name="q" defaultValue={q} className={inputCls} /></div>
          <div><Label htmlFor="from">From</Label><input id="from" name="from" type="date" defaultValue={from} className={inputCls} /></div>
          <div><Label htmlFor="to">To</Label><input id="to" name="to" type="date" defaultValue={to} className={inputCls} /></div>
          <div className="flex flex-col gap-2 sm:flex-row lg:col-span-4">
            <PBtn className={`${btnCls} w-full sm:w-auto`}>Search</PBtn>
            <Link href="/admin/donations?show=1" className={`${btn2Cls} w-full sm:w-auto`}>Open latest entries</Link>
            {opened && <Link href="/admin/donations" className={`${btn2Cls} w-full sm:w-auto`}>Close list</Link>}
          </div>
        </form>
      </Card>

      {opened && (<>
        <p className="mb-3 text-sm text-muted">{count} {count === 1 ? "entry" : "entries"}{q || from || to ? " found" : ""}.</p>
        <Table head={["Date", "Voucher", "Donor", "CNIC", "Amount", "Method", "Reference", "Days added", ""]} empty={data.length ? undefined : "No entries found."}>
          {data.map((d) => (
            <tr key={d.id}>
              <Td className="whitespace-nowrap">{dmy(d.donated_on)}</Td>
              <Td className="whitespace-nowrap">{vmap.get(d.id) ? <Link href={`/admin/cashbook/voucher/${vmap.get(d.id)!.id}`} className="text-green hover:underline" dir="ltr">{vmap.get(d.id)!.voucher_no}</Link> : "—"}</Td>
              <Td>{d.member_id ? <Link href={`/admin/members/${d.member_id}`} className="text-green hover:underline">{d.donor_name}</Link> : d.donor_name ?? "—"}</Td>
              <Td className="whitespace-nowrap">{d.cnic ?? "—"}</Td>
              <Td className="whitespace-nowrap font-medium">{rs(d.amount)}</Td>
              <Td>{d.method ?? "—"}</Td><Td>{d.reference ?? "—"}</Td><Td>{d.days_added ?? 0}</Td>
              <Td className="whitespace-nowrap">{d.member_id ? <Link href={`/admin/donations/thank/${d.id}`} className="font-medium text-ink underline">Thank you</Link> : null}</Td>
            </tr>
          ))}
        </Table>
        <Pager base="/admin/donations" params={{ q, from, to, show: sp.show }} page={page} total={count} size={PAGE_SIZE} />
      </>)}
    </>
  );
}
