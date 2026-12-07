import Link from "next/link";
import { Badge, H1, Pager, Table, Td, btn2Cls, btnCls, dmy, searchInputCls } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { effectiveStatus } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { PBtn } from "@/components/Busy";

const STATUSES = ["Underprocess", "Active", "Expired", "Banned"] as const;

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const q = safeTerm(sp.q ?? "");
  const page = pageOf(sp.page);

  const db = await createClient();
  let query = db
    .from("members")
    .select("id, registration_no, full_name, cnic, mobile, membership_type, status, valid_upto, registered_on", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`full_name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,registration_no.ilike.%${q}%`);
  const { data, count, error } = await query;

  const tab = (label: string, value?: string) => (
    <Link href={value ? `/admin/members?status=${value}` : "/admin/members"}
      className={cn("inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold", (status ?? "") === (value ?? "") ? "bg-ink text-white" : "bg-wash text-ink hover:bg-line")}>
      {label}
    </Link>
  );

  return (
    <>
      <H1 sub="Search by name, CNIC, mobile or registration number.">Members</H1>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="tablist">
        {tab("All")}{tab("Waiting", "Underprocess")}{tab("Active", "Active")}{tab("Expired", "Expired")}{tab("Banned", "Banned")}
      </div>
      <form className="mb-6 flex max-w-xl gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Search…" className={searchInputCls} aria-label="Search members" />
        <PBtn className={btnCls}>Search</PBtn>
        {q && <Link href={status ? `/admin/members?status=${status}` : "/admin/members"} className={btn2Cls}>Clear</Link>}
      </form>
      {error && <p role="alert" className="mb-4 text-danger">Could not load members.</p>}
      <Table head={["Reg. no", "Name", "CNIC", "Mobile", "Type", "Status", "Valid up to"]} empty={data?.length ? undefined : "No members found."}>
        {(data ?? []).map((m) => (
          <tr key={m.id} className="hover:bg-wash/40">
            <Td><Link href={`/admin/members/${m.id}`} className="font-semibold text-green hover:underline">{m.registration_no}</Link></Td>
            <Td>{m.full_name}</Td>
            <Td className="whitespace-nowrap">{m.cnic}</Td>
            <Td className="whitespace-nowrap">{m.mobile}</Td>
            <Td>{m.membership_type}</Td>
            <Td><Badge value={effectiveStatus(m.status, m.valid_upto)} /></Td>
            <Td className="whitespace-nowrap">{dmy(m.valid_upto)}</Td>
          </tr>
        ))}
      </Table>
      <Pager base="/admin/members" params={{ status, q }} page={page} total={count ?? 0} size={PAGE_SIZE} />
    </>
  );
}
