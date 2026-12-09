import Link from "next/link";
import { Badge, H1, btn2Cls, btnCls, dmy, rs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { stageOf } from "@/lib/case-stage";
import { createClient } from "@/lib/supabase/server";

/** Step 1 of a charity case: new requests waiting for someone, and the ones already given to a person. */
export default async function CaseAssigned() {
  await requireStaff(["super_admin", "finance", "viewer"]);
  const db = await createClient();
  const cols = "id, crn, name, mobile, help_type, amount_required, status, decision, created_at, assigned_to, assigned_contact";
  const [waiting, given] = await Promise.all([
    db.from("grant_requests").select(cols).eq("status", "New").eq("decision", "").order("created_at").limit(100),
    db.from("grant_requests").select(cols).eq("status", "Assigned").eq("decision", "").order("created_at").limit(100),
  ]);

  const list = (rows: NonNullable<typeof waiting.data>, empty: string, action: string, primary: boolean) => (
    rows.length === 0 ? <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-muted">{empty}</p> : (
      <ul className="grid gap-3 xl:grid-cols-2">
        {rows.map((g) => (
          <li key={g.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="break-words font-semibold text-ink">{g.name}</p><p className="text-sm text-muted">{g.crn} · {dmy(g.created_at)}</p></div>
              <Badge value={stageOf(g.status, g.decision)} />
            </div>
            <p className="mt-2 break-words text-sm">{g.help_type} · <strong>{rs(g.amount_required)}</strong></p>
            {g.assigned_to && <p className="break-words text-sm text-muted">Assigned to <strong className="text-ink">{g.assigned_to}</strong>{g.assigned_contact && <> · <span dir="ltr">{g.assigned_contact}</span></>}</p>}
            <Link href={`/admin/help/${g.id}`} className={`${primary ? btnCls : btn2Cls} mt-3 w-full sm:w-auto`}>{action}</Link>
          </li>
        ))}
      </ul>
    )
  );

  return (
    <>
      <H1 sub="Give each new request to a person. They contact the applicant and verify the case.">Case assigned</H1>
      <section className="mb-8">
        <h2 className="mb-3 !text-lg !font-semibold">Waiting to be assigned <span className="font-normal text-muted">· {waiting.data?.length ?? 0}</span></h2>
        {list(waiting.data ?? [], "No new request is waiting.", "Assign this case", true)}
      </section>
      <section>
        <h2 className="mb-3 !text-lg !font-semibold">Assigned, being verified <span className="font-normal text-muted">· {given.data?.length ?? 0}</span></h2>
        {list(given.data ?? [], "No case is waiting for verification.", "Open case", false)}
      </section>
    </>
  );
}
