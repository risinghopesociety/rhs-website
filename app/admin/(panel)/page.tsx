import Link from "next/link";
import { Flash, H1, rs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CASE_EVENT_TEXT, dmyTimeKarachi } from "@/lib/case-ledger";
import { hasModule } from "@/lib/admin/auth";

import { getBadges } from "@/lib/admin/badges";
import type { Staff } from "@/lib/admin/auth";

const MSG: Record<string, string> = { forbidden: "Your role cannot open that page." };

type Job = { href: string; title: string; hint: string; need?: Parameters<typeof hasModule>[1] };
const JOBS: Job[] = [
  { href: "/admin/donations", title: "Receive donation", hint: "Someone gave money. Write it and print the receipt.", need: "donations" },
  { href: "/admin/cashbook/issue", title: "Give help money", hint: "Pay a case or an office expense.", need: "cashbook" },
  { href: "/admin/cashbook/issue?kind=expense", title: "Add office expense", hint: "Transport, stationery and so on.", need: "cashbook" },
  { href: "/admin/cashbook/transfer", title: "Move money", hint: "From one account to another.", need: "cashbook" },
  { href: "/admin/help", title: "Charity cases", hint: "See, approve or follow a help request.", need: "help" },
  { href: "/admin/members", title: "Members", hint: "Find, approve or correct a member.", need: "members" },
  { href: "/admin/cashbook", title: "Cash book", hint: "See every rupee in and out.", need: "cashbook" },
  { href: "/admin/messages", title: "Messages", hint: "Read what people wrote to us.", need: "messages" },
];

function Todo({ items }: { items: [number, string, string][] }) {
  const open = items.filter(([n]) => n > 0);
  return (
    <section className="mb-7">
      <h2 className="mb-3 !text-lg !font-semibold">What needs you now</h2>
      {open.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-4 font-medium text-ink">Nothing is waiting. All work is done.</p>
      ) : (
        <ul className="space-y-2">
          {open.map(([n, text, href]) => (
            <li key={text}>
              <Link href={href} className="flex min-h-14 items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-ink/40">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-danger text-base font-bold text-white">{n > 99 ? "99+" : n}</span>
                <span className="min-w-0 flex-1 break-words font-semibold text-ink">{text}</span>
                <span className="shrink-0 text-sm font-semibold text-ink underline">Open</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function QuickWork({ staff, skip = [] }: { staff: Pick<Staff, "role" | "modules">; skip?: string[] }) {
  const jobs = JOBS.filter((j) => (!j.need || hasModule(staff, j.need)) && !skip.includes(j.href));
  if (!jobs.length) return null;
  return (
    <section className="mb-7">
      <h2 className="mb-3 !text-lg !font-semibold">What do you want to do?</h2>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {jobs.map((j) => (
          <Link key={j.href} href={j.href} className="card-flat min-w-0 rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
            <p className="font-display text-lg font-bold text-ink">{j.title}</p>
            <p className="mt-1 text-sm text-muted">{j.hint}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const staff = await requireStaff();
  const { e } = await searchParams;
  const badges = await getBadges(staff);
  const hello = `Assalam o Alaikum, ${staff.name}`;

  const tile = (label: string, value: string | number, href: string) => (
    <Link key={label} href={href} className="card-flat min-w-0 rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
      <p className="break-words font-display text-xl font-bold text-ink sm:text-3xl">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </Link>
  );

  // Everyone except the super admin sees only their own work.
  if (staff.role !== "super_admin") {
    const adb = createAdminClient();
    const verified = adb ? ((await adb.from("grant_requests").select("id", { count: "exact", head: true }).eq("assigned_user", staff.id).neq("verification_status", "")).count ?? 0) : 0;
    return (
      <>
        <H1 sub="Your work is listed below.">{hello}</H1>
        <Flash error={e ? MSG[e] : undefined} />
        <Todo items={[
          [badges["/admin/verifications"] ?? 0, "Cases waiting for your verification", "/admin/verifications?t=pending"],
          [badges["/admin/messages"] ?? 0, "New messages to read", "/admin/messages"],
        ]} />
        <QuickWork staff={staff} />
        {verified > 0 && <section className="mb-7"><div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{tile("Verified by you", verified, "/admin/verifications?t=verified")}</div></section>}
        {!adb && <p className="rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">The service key is not set on the server, so tasks cannot be read.</p>}
      </>
    );
  }
  const db = await createClient();
  await db.rpc("sync_member_validity");

  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = db.from(table).select("*", { count: "exact", head: true });
    if (f) q = f(q);
    const { count } = await q;
    return count ?? 0;
  };
  const monthStart = todayKarachi().slice(0, 8) + "01";
  const [active, assigned, working, completed, summary, eventsRes] = await Promise.all([
    count("members", (q) => q.eq("status", "Active")),
    count("grant_requests", (q) => q.eq("status", "Assigned").eq("decision", "")),
    count("grant_requests", (q) => q.neq("status", "Closed").eq("decision", "Approved")),
    count("grant_requests", (q) => q.eq("status", "Closed").eq("decision", "Approved")),
    db.rpc("cash_summary", { p_month_start: monthStart }),
    db.from("case_events").select("id, at, actor_name, kind, note, grant_id").order("at", { ascending: false }).limit(5),
  ]);
  const cash = (Array.isArray(summary.data) ? summary.data[0] : null) ?? { total_in: 0, total_out: 0, month_in: 0, month_out: 0 };
  const evs = eventsRes.data ?? [];
  const caseIds = [...new Set(evs.map((x) => x.grant_id))];
  const caseNames = new Map(((caseIds.length ? (await db.from("grant_requests").select("id, crn, name").in("id", caseIds)).data : null) ?? []).map((c) => [c.id, c]));

  return (
    <>
      <H1 sub="Everything that needs you is first. Tap a card to start.">{hello}</H1>
      <Flash error={e ? MSG[e] : undefined} />
      <Todo items={[
        [badges["/admin/help"] ?? 0, "New charity help requests", "/admin/help?s=New"],
        [assigned, "Cases sent to a member, waiting for his verification", "/admin/help?s=Assigned"],
        [badges["/admin/members"] ?? 0, "Members waiting for your approval", "/admin/members?status=Underprocess"],
        [badges["/admin/cashbook/requests"] ?? 0, "Voucher change requests", "/admin/cashbook/requests"],
        [badges["/admin/messages"] ?? 0, "Unread messages", "/admin/messages"],
      ]} />
      <QuickWork staff={staff} />
      <section className="mb-7">
        <h2 className="mb-3 !text-lg !font-semibold">Money</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {tile("Cash balance now", rs(Number(cash.total_in) - Number(cash.total_out)), "/admin/cashbook")}
          {tile("Received this month", rs(cash.month_in), "/admin/cashbook")}
          {tile("Spent this month", rs(cash.month_out), "/admin/cashbook")}
          {tile("Active members", active, "/admin/members?status=Active")}
        </div>
      </section>
      <section className="mb-7">
        <h2 className="mb-3 !text-lg !font-semibold">Help cases</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {tile("Under process", working, "/admin/help?s=Under%20Process")}
          {tile("Completed", completed, "/admin/help?s=Completed")}
        </div>
      </section>
      {evs.length > 0 && (
        <section className="mb-7">
          <h2 className="mb-3 !text-lg !font-semibold">Latest on cases</h2>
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
    </>
  );
}
