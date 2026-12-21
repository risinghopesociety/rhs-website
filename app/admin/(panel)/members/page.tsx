import Link from "next/link";
import { Badge, Flash, H1, Pager, btn2Cls, dmy } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { LiveSearch } from "@/components/admin/LiveSearch";
import { quickStatus } from "./actions";
import { requireModule } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { effectiveStatus } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata = { title: "Members" };

const STATUSES = ["Underprocess", "Active", "Expired", "Banned"] as const;

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; ok?: string; error?: string }> }) {
  const staff = await requireModule("members");
  const writable = true;
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const q = safeTerm(sp.q ?? "");
  const page = pageOf(sp.page);

  const db = await createClient();
  let query = db
    .from("members")
    .select("id, registration_no, full_name, cnic, mobile, membership_type, status, valid_upto, registered_on, photo_url", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`full_name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,registration_no.ilike.%${q}%`);
  const { data, count, error } = await query;
  const { count: pendingReqs } = (await db.from("member_change_requests").select("id", { count: "exact", head: true }).eq("status", "Pending")) as { count: number | null };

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
      <div className="mb-4"><Link href="/admin/members/requests" className={`${btn2Cls} w-full sm:w-auto`}>Correction requests{(pendingReqs ?? 0) > 0 && ` (${pendingReqs} waiting)`}</Link></div>
      <LiveSearch label="Search members…" />
      {error && <p role="alert" className="mb-4 text-danger">Could not load members.</p>}
      {!error && !data?.length && <p className="rounded-2xl border border-line bg-surface px-4 py-10 text-center text-muted">No members found.</p>}
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {(data ?? []).map((m) => {
          const shown = effectiveStatus(m.status, m.valid_upto);
          return (
            <li key={m.id} className="flex min-w-0 items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4">
              <Link href={`/admin/members/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4" aria-label={`Open ${m.full_name}`}>
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-wash-strong text-lg font-semibold text-muted sm:size-14">
                  {m.photo_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={`/admin/api/photo/${m.id}?t=1`} alt="" loading="lazy" width={56} height={56} className="size-full object-cover" />
                    : (m.full_name ?? "?").trim().charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 break-words font-semibold text-ink">{m.full_name}</span>
                  <span className="block truncate text-sm text-muted">{m.registration_no} · {m.membership_type}</span>
                  <span className="block truncate text-sm text-ink-soft" dir="ltr">{m.cnic}{m.mobile && ` · ${m.mobile}`}</span>
                </span>
              </Link>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Badge value={shown} />
                {shown === "Underprocess" && (
                  <form action={quickStatus}>
                    <input type="hidden" name="id" value={m.id} /><input type="hidden" name="to" value="Active" />
                    <input type="hidden" name="filter" value={status ?? ""} /><input type="hidden" name="q" value={q} />
                    <ConfirmButton message={`Approve ${m.full_name}?`} className="inline-flex min-h-9 items-center rounded-lg bg-ok-wash px-3 text-sm font-semibold text-ok-deep">Approve</ConfirmButton>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <Pager base="/admin/members" params={{ status, q }} page={page} total={count ?? 0} size={PAGE_SIZE} />
    </>
  );
}
