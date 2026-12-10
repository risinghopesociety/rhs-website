import Link from "next/link";
import { Badge, Flash, H1, Pager, btn2Cls, dmy } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { LiveSearch } from "@/components/admin/LiveSearch";
import { quickStatus } from "./actions";
import { WRITE_MEMBERS, can, requireStaff } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { effectiveStatus } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

const STATUSES = ["Underprocess", "Active", "Expired", "Banned"] as const;

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; ok?: string; error?: string }> }) {
  const staff = await requireStaff(["super_admin"]);
  const writable = can(staff.role, WRITE_MEMBERS);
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
      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {tab("All")}{tab("Waiting", "Underprocess")}{tab("Active", "Active")}{tab("Expired", "Expired")}{tab("Banned", "Banned")}
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <LiveSearch label="Search members…" />
      {error && <p role="alert" className="mb-4 text-danger">Could not load members.</p>}
      {!error && !data?.length && <p className="rounded-2xl border border-line bg-surface px-4 py-10 text-center text-muted">No members found.</p>}
      <ul className="grid gap-3 xl:grid-cols-2">
        {(data ?? []).map((m) => {
          const shown = effectiveStatus(m.status, m.valid_upto);
          const actions = ([["Active", "Approve"], ["Expired", "Expire"], ["Banned", "Ban"]] as const).filter(([to]) => to !== shown);
          return (
            <li key={m.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-ink">{m.full_name}</p>
                  <p className="text-sm text-muted">{m.registration_no} · {m.membership_type}</p>
                </div>
                <Badge value={shown} />
              </div>
              <p className="mt-2 break-words text-sm">{m.cnic}{m.mobile && <> · <a href={`tel:${m.mobile}`} className="underline">{m.mobile}</a></>}</p>
              {m.valid_upto && <p className="text-sm text-muted">Valid up to {dmy(m.valid_upto)}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
                <Link href={`/admin/members/${m.id}`} className={btn2Cls}>View / edit</Link>
                {writable && actions.map(([to, label]) => (
                  <form key={to} action={quickStatus}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="to" value={to} />
                    <input type="hidden" name="filter" value={status ?? ""} />
                    <input type="hidden" name="q" value={q} />
                    <ConfirmButton message={`Change ${m.full_name} to ${to}?`} className={`inline-flex min-h-11 w-full items-center justify-center rounded-lg px-4 font-medium ${to === "Active" ? "bg-ok-wash text-ok-deep" : to === "Banned" ? "bg-danger/10 text-danger" : "bg-wash-strong text-ink"}`}>
                      {shown !== "Underprocess" && to === "Active" ? "Activate" : label}
                    </ConfirmButton>
                  </form>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <Pager base="/admin/members" params={{ status, q }} page={page} total={count ?? 0} size={PAGE_SIZE} />
    </>
  );
}
