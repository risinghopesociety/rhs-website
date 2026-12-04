import Link from "next/link";
import { addDonation } from "./actions";
import { Card, Flash, H1, Label, Pager, Table, Td, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { WRITE_MEMBERS, can, requireStaff } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export default async function DonationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; page?: string }> }) {
  const staff = await requireStaff(["super_admin", "finance", "viewer"]);
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const db = await createClient();
  const { data, count } = await db
    .from("charity_donations")
    .select("id, member_id, donor_name, cnic, amount, donated_on, method, reference, days_added", { count: "exact" })
    .order("donated_on", { ascending: false }).order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  return (
    <>
      <H1 sub="Every donation also adds an inflow to the cashbook.">Donations</H1>
      <Flash ok={sp.ok} error={sp.error} />

      {can(staff.role, WRITE_MEMBERS) && (
        <Card className="mb-8">
          <h2 className="text-2xl font-semibold">Record a donation</h2>
          <form action={addDonation} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1"><Label htmlFor="who">Member CNIC or registration no.</Label>
              <input id="who" name="who" placeholder="35201-1234567-1 or RHS-2026-12-01" className={inputCls} />
              <p className="mt-1 text-sm text-muted">Leave empty for a donor who is not a member.</p></div>
            <div><Label htmlFor="donor_name">Donor name (non-member only)</Label><input id="donor_name" name="donor_name" className={inputCls} /></div>
            <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
            <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={todayKarachi()} max={todayKarachi()} className={inputCls} /></div>
            <div><Label htmlFor="method">Method</Label><input id="method" name="method" placeholder="Bank, Cash, JazzCash…" className={inputCls} /></div>
            <div><Label htmlFor="reference">Reference / slip no.</Label><input id="reference" name="reference" className={inputCls} /></div>
            <div className="sm:col-span-2 lg:col-span-3"><Label htmlFor="note">Note</Label><input id="note" name="note" className={inputCls} /></div>
            <div><PBtn className={btnCls}>Save donation</PBtn></div>
          </form>
        </Card>
      )}

      <Table head={["Date", "Donor", "CNIC", "Amount", "Method", "Reference", "Days added"]} empty={data?.length ? undefined : "No donations yet."}>
        {(data ?? []).map((d) => (
          <tr key={d.id}>
            <Td className="whitespace-nowrap">{dmy(d.donated_on)}</Td>
            <Td>{d.member_id ? <Link href={`/admin/members/${d.member_id}`} className="text-green hover:underline">{d.donor_name}</Link> : d.donor_name ?? "—"}</Td>
            <Td className="whitespace-nowrap">{d.cnic ?? "—"}</Td>
            <Td className="whitespace-nowrap font-medium">{rs(d.amount)}</Td>
            <Td>{d.method ?? "—"}</Td><Td>{d.reference ?? "—"}</Td><Td>{d.days_added ?? 0}</Td>
          </tr>
        ))}
      </Table>
      <Pager base="/admin/donations" params={{}} page={page} total={count ?? 0} size={PAGE_SIZE} />
    </>
  );
}
