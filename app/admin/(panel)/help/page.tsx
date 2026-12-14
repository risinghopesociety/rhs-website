import Link from "next/link";
import { Badge, H1, Pager, btn2Cls, dmy, rs } from "@/components/admin/ui";
import { LiveSearch } from "@/components/admin/LiveSearch";
import { stageOf } from "@/lib/case-stage";
import { requireModule } from "@/lib/admin/auth";
import { PAGE_SIZE, pageOf, safeTerm } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

const TABS = [["", "Open"], ["New", "New"], ["Assigned", "Assigned"], ["Under Process", "Under process"], ["Completed", "Completed"], ["Rejected", "Rejected"], ["Closed", "Closed (all)"], ["all", "All"]] as const;

export default async function HelpList({ searchParams }: { searchParams: Promise<{ s?: string; q?: string; page?: string }> }) {
  await requireModule("help");
  const sp = await searchParams;
  const tab = TABS.find(([v]) => v === (sp.s ?? ""))?.[0] ?? "";
  const q = safeTerm(sp.q ?? "");
  const page = pageOf(sp.page);

  let query = (await createClient())
    .from("grant_requests")
    .select("id, crn, name, cnic, mobile, help_type, amount_required, status, decision, created_at, updated_at, assigned_to", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (tab === "") query = query.neq("status", "Closed").neq("decision", "Rejected");
  else if (tab === "New" || tab === "Assigned") query = query.eq("status", tab).eq("decision", "");
  else if (tab === "Under Process") query = query.neq("status", "Closed").eq("decision", "Approved");
  else if (tab === "Completed") query = query.eq("status", "Closed").eq("decision", "Approved");
  else if (tab === "Rejected") query = query.eq("decision", "Rejected");
  else if (tab === "Closed") query = query.or("status.eq.Closed,decision.eq.Rejected");
  if (q) query = query.or(`name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,crn.ilike.%${q}%`);
  const { data, count } = await query;

  return (
    <>
      <H1 sub="Search by case number, name, CNIC or mobile.">Charity help</H1>
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([v, label]) => (
          <Link key={v} href={v ? `/admin/help?s=${encodeURIComponent(v)}` : "/admin/help"} className={cn("inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold", (sp.s ?? "") === v ? "bg-ink text-white" : "bg-wash text-ink hover:bg-line")}>{label}</Link>
        ))}
      </div>
      <LiveSearch label="Search cases…" />
      {!data?.length && <p className="rounded-2xl border border-line bg-surface px-4 py-10 text-center text-muted">No requests found.</p>}
      <ul className="grid gap-3 xl:grid-cols-2">
        {(data ?? []).map((g) => (
          <li key={g.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-semibold text-ink">{g.name}</p>
                <p className="text-sm text-muted">{g.crn} · {dmy(g.created_at)}</p>
              </div>
              <Badge value={stageOf(g.status, g.decision)} />
            </div>
            <p className="mt-2 break-words text-sm">{g.help_type} · <strong>{rs(g.amount_required)}</strong></p>
            <p className="break-words text-sm text-muted">{g.cnic}{g.mobile && <> · <a href={`tel:${g.mobile}`} className="underline">{g.mobile}</a></>}</p>
            {g.status !== "Closed" && (() => {
              const days = Math.max(0, Math.floor((Date.now() - new Date(g.updated_at ?? g.created_at).getTime()) / 86_400_000));
              return <p className={cn("text-sm", days >= 7 ? "font-semibold text-danger" : "text-muted")}>{g.assigned_to ? `With ${g.assigned_to} · ` : "Not assigned · "}last update {days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`}{days >= 7 && " · needs a look"}</p>;
            })()}
            <Link href={`/admin/help/${g.id}`} className={`${btn2Cls} mt-3 w-full sm:w-auto`}>View case</Link>
          </li>
        ))}
      </ul>
      <Pager base="/admin/help" params={{ s: sp.s, q }} page={page} total={count ?? 0} size={PAGE_SIZE} />
    </>
  );
}
