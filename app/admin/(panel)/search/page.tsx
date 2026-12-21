import Link from "next/link";
import { H1, Badge, dmy, rs } from "@/components/admin/ui";
import { hasModule, requireStaff } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Search" };

/** One search for everything: members, charity cases and vouchers. Each group shows only what this person may open. */
export default async function SearchAll({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const staff = await requireStaff();
  const raw = ((await searchParams).q ?? "").trim().slice(0, 60);
  const q = raw.replace(/[%,()*\\]/g, " ").trim(); // safe inside a filter
  const db = await createClient();
  const none = { data: [] as never[] };
  const [members, cases, vouchers] = q.length < 2 ? [none, none, none] : await Promise.all([
    hasModule(staff, "members") ? db.from("members").select("id, registration_no, full_name, cnic, mobile, status").or(`full_name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,registration_no.ilike.%${q}%`).limit(8) : none,
    hasModule(staff, "help") ? db.from("grant_requests").select("id, crn, name, status, decision").or(`name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,crn.ilike.%${q}%`).limit(8) : none,
    hasModule(staff, "cashbook") ? db.from("vouchers").select("id, voucher_no, voucher_date, amount, party, status").or(`voucher_no.ilike.%${q}%,party.ilike.%${q}%,details.ilike.%${q}%`).order("voucher_date", { ascending: false }).limit(8) : none,
  ]);
  const m = members.data ?? [], c = cases.data ?? [], v = vouchers.data ?? [];
  const row = "block min-w-0 px-4 py-3 hover:bg-wash";
  const box = (title: string, all: string, list: React.ReactNode, n: number) => n > 0 && (
    <section className="mb-6">
      <div className="mb-2 flex items-baseline justify-between gap-3"><h2 className="!text-lg !font-semibold">{title}</h2><Link href={all} className="text-sm font-semibold text-ink underline">See all</Link></div>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">{list}</ul>
    </section>
  );
  return (
    <>
      <H1 sub="Write a name, CNIC, phone, member no., case no. or voucher no.">Search</H1>
      {q.length < 2 ? <p className="rounded-2xl border border-line bg-surface px-4 py-4 text-muted">Write at least 2 letters in the search box at the top.</p>
        : m.length + c.length + v.length === 0 ? <p className="rounded-2xl border border-line bg-surface px-4 py-4 font-medium text-ink">Nothing found for “{q}”. Check the spelling or try the phone number.</p> : null}
      {box("Members", `/admin/members?q=${encodeURIComponent(q)}`, m.map((x) => (
        <li key={x.id}><Link href={`/admin/members/${x.id}`} className={row}><p className="break-words font-medium text-ink">{x.full_name} <span className="font-normal text-muted">· {x.registration_no}</span></p><p className="text-sm text-muted">{x.mobile} · <Badge value={x.status} /></p></Link></li>
      )), m.length)}
      {box("Charity cases", `/admin/help?q=${encodeURIComponent(q)}`, c.map((x) => (
        <li key={x.id}><Link href={`/admin/help/${x.id}`} className={row}><p className="break-words font-medium text-ink">{x.name} <span className="font-normal text-muted">· {x.crn}</span></p><p className="text-sm text-muted"><Badge value={x.decision || x.status} /></p></Link></li>
      )), c.length)}
      {box("Vouchers", "/admin/cashbook", v.map((x) => (
        <li key={x.id}><Link href={`/admin/cashbook/voucher/${x.id}`} className={row}><p className="break-words font-medium text-ink">{x.voucher_no} <span className="font-normal text-muted">· {rs(x.amount)}</span></p><p className="text-sm text-muted">{dmy(x.voucher_date)}{x.party && <> · {x.party}</>}{x.status === "Cancelled" && <> · Cancelled</>}</p></Link></li>
      )), v.length)}
    </>
  );
}
