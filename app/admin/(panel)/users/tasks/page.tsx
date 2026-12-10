import Link from "next/link";
import { Badge, H1, btn2Cls, dmy, rs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { stageOf } from "@/lib/case-stage";
import { createAdminClient } from "@/lib/supabase/admin";

type Task = { id: string; crn: string; name: string; mobile: string; help_type: string; amount_required: number; status: string; decision: string; created_at: string; assigned_user: string; assigned_to: string };

/** Open charity cases that are assigned to a staff member. A super admin sees everyone's, everyone else sees only their own. */
export default async function TaskAssigned() {
  const me = await requireStaff();
  const mine = me.role !== "super_admin";
  const db = createAdminClient();
  let tasks: Task[] = [];
  if (db) {
    let q = db.from("grant_requests").select("id, crn, name, mobile, help_type, amount_required, status, decision, created_at, assigned_user, assigned_to")
      .not("assigned_user", "is", null).neq("status", "Closed").order("created_at");
    if (mine) q = q.eq("assigned_user", me.id);
    tasks = (((await q.limit(500)).data ?? []) as Task[]).filter((t) => t.assigned_user && t.status !== "Closed");
  }
  const canOpen = true;
  const groups = new Map<string, { name: string; items: Task[] }>();
  for (const t of tasks) {
    const g = groups.get(t.assigned_user) ?? { name: t.assigned_to, items: [] };
    g.items.push(t);
    groups.set(t.assigned_user, g);
  }

  // A person's finished cases (kept short, newest first) so they can look back at their own work.
  let done: Task[] = [];
  if (db && mine) done = ((await db.from("grant_requests").select("id, crn, name, mobile, help_type, amount_required, status, decision, created_at, assigned_user, assigned_to").eq("assigned_user", me.id).eq("status", "Closed").order("updated_at", { ascending: false }).limit(20)).data ?? []) as Task[];

  return (
    <>
      <H1 sub={mine ? "Charity cases given to you that are still open." : "Open charity cases, grouped by the staff member they are assigned to."}>{mine ? "My tasks" : "Task assigned"}</H1>
      {!db && <p className="rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">The service key is not set on the server, so tasks cannot be read.</p>}
      {db && !tasks.length && <p className="rounded-2xl border border-line bg-surface px-4 py-10 text-center text-muted">{mine ? "No cases are assigned to you right now." : "No open case is assigned to a staff member."}</p>}
      <div className="space-y-8">
        {[...groups.entries()].map(([uid, g]) => (
          <section key={uid}>
            {!mine && <h2 className="mb-3 !text-lg !font-semibold">{g.name} <span className="font-normal text-muted">· {g.items.length} open</span></h2>}
            <ul className="grid gap-3 xl:grid-cols-2">
              {g.items.map((t) => (
                <li key={t.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="break-words font-semibold text-ink">{t.name}</p><p className="text-sm text-muted">{t.crn} · {dmy(t.created_at)}</p></div>
                    <Badge value={stageOf(t.status, t.decision)} />
                  </div>
                  <p className="mt-2 break-words text-sm">{t.help_type} · <strong>{rs(t.amount_required)}</strong></p>
                  {t.mobile && <p className="text-sm text-muted">Applicant: <a href={`tel:${t.mobile}`} className="underline" dir="ltr">{t.mobile}</a></p>}
                  {canOpen && <Link href={`/admin/help/${t.id}`} className={`${btn2Cls} mt-3 w-full sm:w-auto`}>Open case</Link>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 !text-lg !font-semibold">Finished <span className="font-normal text-muted">· last {done.length}</span></h2>
          <ul className="grid gap-3 xl:grid-cols-2">
            {done.map((t) => (
              <li key={t.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="break-words font-semibold text-ink">{t.name}</p><p className="text-sm text-muted">{t.crn} · {dmy(t.created_at)}</p></div>
                  <Badge value={stageOf(t.status, t.decision)} />
                </div>
                <Link href={`/admin/help/${t.id}`} className={`${btn2Cls} mt-3 w-full sm:w-auto`}>View case</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
