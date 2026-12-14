import Link from "next/link";
import { Flash, H1, rs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CASE_EVENT_TEXT, dmyTimeKarachi } from "@/lib/case-ledger";
import { NAV, hasModule, visibleNav } from "@/lib/admin/auth";

const MSG: Record<string, string> = { forbidden: "Your role cannot open that page." };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const staff = await requireStaff();
  const { e } = await searchParams;

  const tile = (label: string, value: string | number, href: string) => (
    <Link key={label} href={href} className="card-flat min-w-0 rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
      <p className="break-words font-display text-xl font-bold text-ink sm:text-3xl">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </Link>
  );

  // Everyone except the super admin sees only their own tasks.
  if (staff.role !== "super_admin") {
    const adb = createAdminClient();
    const rows = adb ? ((await adb.from("grant_requests").select("status, decision").eq("assigned_user", staff.id).limit(1000)).data ?? []) : [];
    const n = (f: (r: { status: string; decision: string }) => boolean) => rows.filter(f).length;
    const areas = visibleNav(NAV, staff).filter((l) => l.href !== "/admin" && l.href !== "/admin/users/tasks");
    return (
      <>
        <H1 sub={`Signed in as ${staff.name}`}>Dashboard</H1>
        <Flash error={e ? MSG[e] : undefined} />
        <section className="mb-7">
          <h2 className="mb-3 !text-lg !font-semibold">Your tasks</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {tile("To verify", n((r) => r.status === "Assigned" && r.decision === ""), "/admin/users/tasks")}
            {tile("Under process", n((r) => r.status === "Under Process" && r.decision === "Approved"), "/admin/users/tasks")}
            {tile("Finished", n((r) => r.status === "Closed"), "/admin/users/tasks")}
          </div>
        </section>
        {areas.length > 0 && (
          <section className="mb-7">
            <h2 className="mb-3 !text-lg !font-semibold">Your areas</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              {areas.map((a) => <Link key={a.href} href={a.href} className="card-flat min-w-0 rounded-2xl border border-line bg-surface p-4 font-semibold text-ink hover:border-ink/40">{a.label}</Link>)}
            </div>
          </section>
        )}
        {!adb && <p className="rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">The service key is not set on the server, so tasks cannot be read.</p>}
        <Link href="/admin/users/tasks" className="inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">Open my tasks</Link>
      </>
    );
  }
  const db = await createClient();

  if (hasModule(staff, "members")) await db.rpc("sync_member_validity");

  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = db.from(table).select("*", { count: "exact", head: true });
    if (f) q = f(q);
    const { count } = await q;
    return count ?? 0;
  };
  const money = true;
  const monthStart = todayKarachi().slice(0, 8) + "01";
  const [pending, active, expired, banned, fresh, assigned, working, completed, rejected, unread, summary, editReqs, eventsRes] = await Promise.all([
    count("members", (q) => q.eq("status", "Underprocess")),
    count("members", (q) => q.eq("status", "Active")),
    count("members", (q) => q.eq("status", "Expired")),
    count("members", (q) => q.eq("status", "Banned")),
    count("grant_requests", (q) => q.eq("status", "New").eq("decision", "")),
    count("grant_requests", (q) => q.eq("status", "Assigned").eq("decision", "")),
    count("grant_requests", (q) => q.neq("status", "Closed").eq("decision", "Approved")),
    count("grant_requests", (q) => q.eq("status", "Closed").eq("decision", "Approved")),
    count("grant_requests", (q) => q.eq("decision", "Rejected")),
    count("contact_messages", (q) => q.eq("is_read", false)),
    db.rpc("cash_summary", { p_month_start: monthStart }),
    count("member_change_requests", (q) => q.eq("status", "Pending")),
    db.from("case_events").select("id, at, actor_name, kind, note, grant_id").order("at", { ascending: false }).limit(8),
  ]);
  const cash = (Array.isArray(summary.data) ? summary.data[0] : null) ?? { total_in: 0, total_out: 0, month_in: 0, month_out: 0 };
  // Latest happenings on the charity cases (names looked up in one go).
  const evs = eventsRes.data ?? [];
  const caseIds = [...new Set(evs.map((x) => x.grant_id))];
  const caseNames = new Map(((caseIds.length ? (await db.from("grant_requests").select("id, crn, name").in("id", caseIds)).data : null) ?? []).map((c) => [c.id, c]));

  const group = (title: string, tiles: [string, string | number, string][]) => (
    <section className="mb-7">
      <h2 className="mb-3 !text-lg !font-semibold">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {tiles.map(([label, value, href]) => (
          <Link key={label} href={href} className="card-flat min-w-0 rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
            <p className="break-words font-display text-xl font-bold text-ink sm:text-3xl">{value}</p>
            <p className="mt-1 text-sm text-muted">{label}</p>
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <>
      <H1 sub={`Signed in as ${staff.name}`}>Dashboard</H1>
      <Flash error={e ? MSG[e] : undefined} />
      {(editReqs > 0 || pending > 0 || fresh > 0 || assigned > 0) && group("Needs your attention", [
        ["Member edits to approve", editReqs, "/admin/members/requests"],
        ["Members waiting", pending, "/admin/members?status=Underprocess"],
        ["New charity cases", fresh, "/admin/help?s=New"],
        ["Waiting for verification", assigned, "/admin/help?s=Assigned"],
      ])}
      {evs.length > 0 && (
        <section className="mb-7">
          <h2 className="mb-3 !text-lg !font-semibold">Case activity</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {evs.map((x) => {
              const c = caseNames.get(x.grant_id);
              return (
                <li key={x.id}>
                  <Link href={`/admin/help/${x.grant_id}`} className="block min-w-0 px-4 py-3 hover:bg-wash">
                    <p className="break-words font-medium text-ink">{CASE_EVENT_TEXT[x.kind] ?? x.kind}{c && <span className="font-normal text-muted"> · {c.crn} · {c.name}</span>}</p>
                    <p className="text-sm text-muted">{dmyTimeKarachi(x.at)}{x.actor_name && <> · {x.actor_name}</>}</p>
                    {x.note && <p className="mt-0.5 line-clamp-2 break-words text-sm text-ink-soft">{x.note}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {group("Members", [
        ["Waiting for approval", pending, "/admin/members?status=Underprocess"],
        ["Active", active, "/admin/members?status=Active"],
        ["Expired", expired, "/admin/members?status=Expired"],
        ["Banned", banned, "/admin/members?status=Banned"],
      ])}
      {money && group("Money", [
        ["Money in this month", rs(cash.month_in), "/admin/cashbook"],
        ["Total money in", rs(cash.total_in), "/admin/cashbook"],
        ["Total money out", rs(cash.total_out), "/admin/cashbook"],
        ["Cash balance", rs(Number(cash.total_in) - Number(cash.total_out)), "/admin/cashbook"],
      ])}
      {money && group("Help cases", [
        ["New", fresh, "/admin/help?s=New"],
        ["Assigned", assigned, "/admin/help?s=Assigned"],
        ["Under process", working, "/admin/help?s=Under%20Process"],
        ["Completed", completed, "/admin/help?s=Completed"],
        ["Rejected", rejected, "/admin/help?s=Rejected"],
      ])}
      {group("Messages", [["Unread messages", unread, "/admin/messages"]])}
    </>
  );
}
