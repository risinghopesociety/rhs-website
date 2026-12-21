import Link from "next/link";
import { Badge, H1, dmy } from "@/components/admin/ui";
import { hasModule, requireStaff } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Verifications" };

type Row = { id: string; crn: string; name: string; help_type: string; address: string; assigned_at: string | null; created_at: string; assigned_to: string; verification_status: string };
const TABS = [["all", "All"], ["pending", "Pending"], ["verified", "Verified"]] as const;

/** Cases sent to a member for a visit. Only the verification part: no costs, no closing. The person who manages charity help sees every case. */
export default async function Verifications({ searchParams }: { searchParams: Promise<{ t?: string; ok?: string }> }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.t) ? (sp.t as string) : "all";
  const all = hasModule(me, "help");
  const db = createAdminClient();
  let rows: Row[] = [];
  if (db) {
    let q = db.from("grant_requests").select("id, crn, name, help_type, address, assigned_at, created_at, assigned_to, verification_status").neq("assigned_to", "");
    q = all ? q : q.eq("assigned_user", me.id);
    rows = ((await q.order("assigned_at", { ascending: false, nullsFirst: false }).limit(300)).data ?? []) as Row[];
  }
  const pending = rows.filter((r) => !r.verification_status);
  const shown = tab === "pending" ? pending : tab === "verified" ? rows.filter((r) => r.verification_status) : rows;
  const count = { all: rows.length, pending: pending.length, verified: rows.length - pending.length };

  return (
    <>
      <H1 sub={all ? "Every case sent to a member for a visit." : "Cases where you were asked to visit the applicant and tell us if they really need help."}>Verifications</H1>
      {!db && <p className="rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">The service key is not set on the server, so cases cannot be read.</p>}
      <nav aria-label="Verification list" className="mb-4 grid grid-cols-3 gap-2 sm:max-w-md">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/admin/verifications?t=${k}`} aria-current={tab === k ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-semibold ${tab === k ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink/40"}`}>
            {label}<span className={tab === k ? "text-white/80" : "text-muted"}>{count[k]}</span>
          </Link>
        ))}
      </nav>
      {db && !shown.length && <p className="rounded-2xl border border-line bg-surface px-4 py-10 text-center text-muted">{tab === "pending" ? "Nothing is waiting for your verification." : tab === "verified" ? "No verified case yet." : "No case has been given to you for verification."}</p>}
      <ul className="grid gap-3 xl:grid-cols-2">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/verifications/${r.id}`} className="card-flat flex min-w-0 items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
              <span className="min-w-0">
                <span className="block break-words font-semibold text-ink">{r.name}</span>
                <span className="block text-sm text-muted">{r.crn} · {r.help_type} · {dmy(r.assigned_at ?? r.created_at)}</span>
                {r.address && <span className="mt-1 line-clamp-2 block break-words text-sm text-ink-soft">{r.address}</span>}
                {all && <span className="mt-1 block text-sm text-muted">With {r.assigned_to}</span>}
              </span>
              <span className="shrink-0">{r.verification_status ? <Badge value={r.verification_status === "Approved" ? "Verified" : "Not deserving"} /> : <Badge value="Pending" />}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
