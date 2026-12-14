import Link from "next/link";
import { addDonation } from "./actions";
import { Card, Flash, H1, Label, Pager, Table, Td, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { MemberPicker } from "@/components/admin/MemberPicker";
import { PBtn } from "@/components/Busy";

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

  return (
    <>
      <H1 sub="Every donation also adds an inflow to the cashbook.">Charity entry</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <Card className="mb-8">
        <h2 className="text-xl font-bold">New charity entry</h2>
        <form action={addDonation} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 sm:col-span-2 lg:col-span-3"><MemberPicker key={sp.ok} /></div>
          <div><Label htmlFor="donor_name">Donor name (non-member only)</Label><input id="donor_name" name="donor_name" className={inputCls} /></div>
          <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
          <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={todayKarachi()} max={todayKarachi()} className={inputCls} /></div>
          <div><Label htmlFor="method">Method</Label><input id="method" name="method" placeholder="Bank, Cash, JazzCash…" className={inputCls} /></div>
          <div><Label htmlFor="reference">Reference / slip no.</Label><input id="reference" name="reference" className={inputCls} /></div>
          <div className="sm:col-span-2 lg:col-span-3"><Label htmlFor="note">Note</Label><input id="note" name="note" className={inputCls} /></div>
          <div><PBtn className={btnCls}>Save donation</PBtn></div>
        </form>
        <p className="mt-3 text-sm text-muted">After saving a member's donation you can send the thank-you message on WhatsApp or email, or print the letter.</p>
      </Card>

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
        <Table head={["Date", "Donor", "CNIC", "Amount", "Method", "Reference", "Days added", ""]} empty={data.length ? undefined : "No entries found."}>
          {data.map((d) => (
            <tr key={d.id}>
              <Td className="whitespace-nowrap">{dmy(d.donated_on)}</Td>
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
