import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { saveVerification } from "../actions";
import { Badge, Card, Flash, H1, Label, btn2Cls, btnCls, dmy, inputCls } from "@/components/admin/ui";
import { VerifyEvidence } from "@/components/admin/VerifyEvidence";
import { VerifyEvidenceView } from "@/components/admin/VerifyEvidenceView";
import { PBtn } from "@/components/Busy";
import { hasModule, requireStaff } from "@/lib/admin/auth";
import { dmyKarachi } from "@/lib/case-ledger";
import { createAdminClient } from "@/lib/supabase/admin";

/** One case, verification only: who the applicant is and where they live, and one form for the field report. */
export default async function VerifyCase({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminClient();
  if (!db) notFound();
  const { data: g } = await db.from("grant_requests").select("id, crn, name, father_name, cnic, mobile, address, help_type, amount_required, created_at, assigned_at, assigned_to, assigned_user, status, decision, verification_status, verification_note").eq("id", id).maybeSingle();
  if (!g) notFound();
  // photos and location come from migration 0018; the page still opens before it is run
  const ev = (await db.from("grant_requests").select("verification_photos, verification_location").eq("id", id).maybeSingle()).data as { verification_photos: string[] | null; verification_location: string | null } | null;
  const manager = hasModule(me, "help");
  if (!manager && g.assigned_user !== me.id) redirect("/admin?e=forbidden");

  const done = Boolean(g.verification_status);
  const canWrite = !manager && !done && g.status === "Assigned" && g.decision === "";
  const fact = (l: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="shrink-0 text-muted">{l}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{v || "—"}</dd></div>
  );

  return (
    <>
      <Link href="/admin/verifications" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Verifications</Link>
      <H1 sub={g.help_type ?? ""}>{g.crn}</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="self-start">
          <h2 className="mb-2 text-xl font-bold">Applicant</h2>
          <dl>
            {fact("Name", g.name)}{fact("Father / husband", g.father_name)}{fact("CNIC", <span dir="ltr">{g.cnic}</span>)}
            {fact("Mobile", g.mobile ? <a href={`tel:${g.mobile}`} dir="ltr" className="underline">{g.mobile}</a> : "")}
            {fact("Address", g.address)}{fact("Help needed", g.help_type)}
            {fact("Case given on", dmyKarachi(g.assigned_at ?? g.created_at))}
          </dl>
        </Card>

        <Card className="self-start">
          <h2 className="text-xl font-bold">Your verification report</h2>
          {canWrite ? (
            <form action={saveVerification} encType="multipart/form-data" className="mt-3 space-y-4">
              <input type="hidden" name="id" value={g.id} />
              <p className="text-sm text-muted">Visit the applicant and see their situation. Then tell us if they truly deserve charity. You can send this only once.</p>
              <fieldset>
                <legend className="text-sm font-medium text-ink">Is this person deserving?</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {[["Approved", "Yes, deserving"], ["Rejected", "No, not deserving"]].map(([v, l]) => (
                    <label key={v} className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line-strong px-2 text-center font-medium text-ink has-checked:border-ink has-checked:bg-wash-strong">
                      <input type="radio" name="result" value={v} required className="size-5 shrink-0 accent-green" />{l}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div><Label htmlFor="note">Your comments</Label><textarea id="note" name="note" rows={5} required minLength={5} maxLength={1000} placeholder="What did you see? Family, house, income, why they need help." className={inputCls} /></div>
              <VerifyEvidence />
              <PBtn className={`${btnCls} w-full sm:w-auto`}>Send report</PBtn>
            </form>
          ) : done ? (
            <div className="mt-3 space-y-3">
              <p className="flex flex-wrap items-center gap-2 font-medium text-ink">Result: <Badge value={g.verification_status === "Approved" ? "Verified" : "Not deserving"} /> <span className="text-muted">{g.verification_status === "Approved" ? "deserving" : "not deserving"}</span></p>
              <p className="break-words rounded-lg bg-wash-strong px-3 py-2 text-ink">{g.verification_note}</p>
              <VerifyEvidenceView id={g.id} photos={ev?.verification_photos ?? null} location={ev?.verification_location ?? null} />
              <p className="text-sm text-muted">{manager ? "The report is in. Decide on the case from Charity help." : "Thank you. Your part in this case is finished."}</p>
              {manager && <Link href={`/admin/help/${g.id}`} className={`${btn2Cls} w-full sm:w-auto`}>Open the full case</Link>}
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-muted">Waiting for the field report from {g.assigned_to}.</p>
              {manager && <Link href={`/admin/help/${g.id}`} className={`${btn2Cls} w-full sm:w-auto`}>Open the full case</Link>}
            </div>
          )}
        </Card>
      </div>
      <p className="mt-4 text-sm text-muted">Applied on {dmy(g.created_at)}.</p>
    </>
  );
}
