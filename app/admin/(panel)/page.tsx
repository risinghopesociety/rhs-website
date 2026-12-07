import Link from "next/link";
import { Card, Flash, H1, rs } from "@/components/admin/ui";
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
  const monthStart = todayKarachi().slice(0, 8) + "01";
  const [pending, active, expired, banned, openCases, unread, monthRows] = await Promise.all([
    count("members", (q) => q.eq("status", "Underprocess")),
    count("members", (q) => q.eq("status", "Active")),
    count("members", (q) => q.eq("status", "Expired")),
    count("members", (q) => q.eq("status", "Banned")),
    count("grant_requests", (q) => q.neq("status", "Closed")),
    count("contact_messages", (q) => q.eq("is_read", false)),
    db.from("charity_donations").select("amount").gte("donated_on", monthStart).limit(5000),
  ]);
  const monthTotal = (monthRows.data ?? []).reduce((s, r) => s + Number(r.amount), 0);

  const tile = (label: string, value: string | number, href: string, hint?: string) => (
    <Link href={href} className="rounded-2xl border border-line bg-surface card-flat p-4 transition-colors sm:p-6 hover:border-ink/40">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 break-words font-display text-2xl font-bold text-ink sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
    </Link>
  );

  return (
    <>
      <H1 sub={`Signed in as ${staff.name}`}>Dashboard</H1>
      <Flash error={e ? MSG[e] : undefined} />
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {tile("Waiting for approval", pending, "/admin/members?status=Underprocess", "new registrations")}
        {tile("Active members", active, "/admin/members?status=Active")}
        {tile("Expired members", expired, "/admin/members?status=Expired")}
        {tile("Banned", banned, "/admin/members?status=Banned")}
        {tile("Open help cases", openCases, "/admin/help")}
        {tile("Unread messages", unread, "/admin/messages")}
        {tile("Donations this month", rs(monthTotal), "/admin/donations")}
      </div>
      <Card className="mt-8">
        <p className="text-ink-soft">New registrations stay <strong>Under process</strong> until a finance user or super admin approves them from the member page.</p>
      </Card>
    </>
  );
}
