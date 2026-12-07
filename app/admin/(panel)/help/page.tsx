import Link from "next/link";
import { Badge, H1, Pager, Table, Td, btn2Cls, btnCls, dmy, searchInputCls, rs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { PBtn } from "@/components/Busy";

const TABS = [["", "Open"], ["New", "New"], ["Assigned", "Assigned"], ["Closed", "Closed"], ["all", "All"]] as const;

export default async function HelpList({ searchParams }: { searchParams: Promise<{ s?: string; q?: string; page?: string }> }) {
  await requireStaff(["super_admin", "finance", "viewer"]);
  const sp = await searchParams;
  const tab = TABS.find(([v]) => v === (sp.s ?? ""))?.[0] ?? "";
  const q = safeTerm(sp.q ?? "");
  const page = pageOf(sp.page);

  let query = (await createClient())
    .from("grant_requests")
    .select("id, crn, name, cnic, mobile, help_type, amount_required, status, decision, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (tab === "") query = query.neq("status", "Closed");
  else if (tab !== "all") query = query.eq("status", tab);
  if (q) query = query.or(`name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,crn.ilike.%${q}%`);
  const { data, count } = await query;

  return (
    <>
      <H1 sub="Search by case number, name, CNIC or mobile.">Help requests</H1>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {TABS.map(([v, label]) => (
          <Link key={v} href={v ? `/admin/help?s=${v}` : "/admin/help"} className={cn("inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold", (sp.s ?? "") === v ? "bg-ink text-white" : "bg-wash text-ink hover:bg-line")}>{label}</Link>
        ))}
      </div>
      <form className="mb-6 flex max-w-xl gap-2">
        {sp.s && <input type="hidden" name="s" value={sp.s} />}
        <input name="q" defaultValue={q} placeholder="Search…" aria-label="Search help requests" className={searchInputCls} />
        <PBtn className={btnCls}>Search</PBtn>
        {q && <Link href="/admin/help" className={btn2Cls}>Clear</Link>}
      </form>
      <Table head={["Case", "Name", "CNIC", "Help", "Amount", "Status", "Decision", "Date"]} empty={data?.length ? undefined : "No requests found."}>
        {(data ?? []).map((g) => (
          <tr key={g.id} className="hover:bg-wash/40">
            <Td><Link href={`/admin/help/${g.id}`} className="font-semibold text-green hover:underline">{g.crn}</Link></Td>
            <Td>{g.name}</Td><Td className="whitespace-nowrap">{g.cnic}</Td><Td>{g.help_type}</Td>
            <Td className="whitespace-nowrap">{rs(g.amount_required)}</Td>
            <Td><Badge value={g.status} /></Td>
            <Td>{g.decision ? <Badge value={g.decision} /> : "—"}</Td>
            <Td className="whitespace-nowrap">{dmy(g.created_at)}</Td>
          </tr>
        ))}
      </Table>
      <Pager base="/admin/help" params={{ s: sp.s, q }} page={page} total={count ?? 0} size={PAGE_SIZE} />
    </>
  );
}
