import Link from "next/link";
import { Flash, H1, rs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const MSG: Record<string, string> = { forbidden: "Your role cannot open that page." };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const staff = await requireStaff();
  const { e } = await searchParams;
  const db = await createClient();

  if (staff.role === "super_admin" || staff.role === "finance") await db.rpc("sync_member_validity");

  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = db.from(table).select("*", { count: "exact", head: true });
    if (f) q = f(q);
    const { count } = await q;
    return count ?? 0;
  };
  const money = staff.role !== "editor";
  const monthStart = todayKarachi().slice(0, 8) + "01";
  const [pending, active, expired, banned, fresh, assigned, working, completed, rejected, unread, summary, monthRows] = await Promise.all([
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
    db.from("charity_donations").select("amount").gte("donated_on", monthStart).limit(5000),
  ]);
  const monthTotal = (monthRows.data ?? []).reduce((s, r) => s + Number(r.amount), 0);
  const cash = (Array.isArray(summary.data) ? summary.data[0] : null) ?? { total_in: 0, total_out: 0 };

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
      {group("Members", [
        ["Waiting for approval", pending, "/admin/members?status=Underprocess"],
        ["Active", active, "/admin/members?status=Active"],
        ["Expired", expired, "/admin/members?status=Expired"],
        ["Banned", banned, "/admin/members?status=Banned"],
      ])}
      {money && group("Money", [
        ["Charity this month", rs(monthTotal), "/admin/donations"],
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
      {staff.role !== "viewer" && group("Messages", [["Unread messages", unread, "/admin/messages"]])}
    </>
  );
}
