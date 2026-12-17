import Link from "next/link";
import { VerifyEvidenceView } from "@/components/admin/VerifyEvidenceView";
import { notFound } from "next/navigation";
import { updateCase } from "../actions";
import { Badge, Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { addCaseCost, saveProject } from "../project-actions";
import { MediaListField } from "@/components/admin/MediaFields";
import { CASE_EVENT_TEXT, dmyKarachi, dmyTimeKarachi, isoDmy, withTotals } from "@/lib/case-ledger";
import { todayKarachi } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ConfirmStep } from "@/components/admin/ConfirmStep";
import { stageOf } from "@/lib/case-stage";
import { hasModule, requireStaff } from "@/lib/admin/auth";
import { caseAccess } from "@/lib/admin/case-access";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { assignableStaff, roleLabel } from "@/lib/admin/staff";
import { PBtn } from "@/components/Busy";

export default async function CasePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  // The super admin opens any case. Everyone else opens only a case assigned to them.
  const access = await caseAccess(staff, id);
  if (!access) redirect("/admin?e=forbidden");
  if (access.owner) redirect(`/admin/verifications/${id}`); // the assigned member only does the field verification
  const isSuper = hasModule(staff, "help"); // may manage every case (assign, reopen, put on the website)
  const db = isSuper ? await createClient() : createAdminClient();
  if (!db) notFound();
  const { data: g } = await db.from("grant_requests").select("*").eq("id", id).maybeSingle();
  if (!g) notFound();
  const stageNow = stageOf(g.status, g.decision);
  const hasCosts = stageNow === "Under Process" || stageNow === "Completed";
  const { data: costRows } = hasCosts ? await db.from("case_costs").select("id, cost_date, details, debit, credit").eq("grant_id", g.id).order("cost_date").order("created_at") : { data: null };
  const costs = withTotals((costRows ?? []).map((c) => ({ date: c.cost_date, details: c.details, debit: Number(c.debit), credit: Number(c.credit) })));
  const work = stageNow === "Completed" ? (await createAdminClient()?.from("works").select("*").eq("grant_id", g.id).maybeSingle())?.data ?? null : null;
  const bi = (k: string) => ((work?.[k] as { en: string; ur: string } | null) ?? { en: "", ur: "" });
  const people = isSuper ? await assignableStaff() : [];
  // Tolerant: the history table comes from migration 0013.
  const { data: events } = await db.from("case_events").select("id, at, actor_name, kind, note").eq("grant_id", g.id).order("at", { ascending: false }).limit(60);

  const stage = stageOf(g.status, g.decision);
  const steps = ["Assigned", "Verification", "Under process", stage === "Rejected" ? "Closed" : "Completed"];
  // The step being worked on now. A finished case has every step ticked (a rejected one skips "Under process").
  const at = stage === "New" ? 0 : stage === "Assigned" ? 1 : stage === "Under Process" ? 2 : 4;
  if (stage === "Rejected") steps[2] = "Not needed";
  const hidden = (step: string) => (<><input type="hidden" name="id" value={g.id} /><input type="hidden" name="step" value={step} /></>);
  const note = (
    <div><Label htmlFor="decision_note">Message shown to the applicant (optional)</Label><textarea id="decision_note" name="decision_note" rows={3} defaultValue={g.decision_note} className={inputCls} /></div>
  );

  const fact = (l: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="text-muted">{l}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{v || "—"}</dd></div>
  );

  return (
    <>
      <Link href="/admin/help" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← All requests</Link>
      <H1 sub={g.help_type ?? ""}>{g.crn}</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((label, i) => {
          const state = i < at ? "done" : i === at ? "now" : "next";
          return (
            <li key={label} aria-current={state === "now" ? "step" : undefined}
              className={`flex min-h-14 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${state === "now" ? "border-ink bg-ink text-white" : state === "done" ? "border-line bg-ok-wash text-ok-deep" : "border-line bg-white text-muted"}`}>
              <span className="shrink-0">{state === "done" ? "✓" : i + 1}</span>{label}
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="self-start">
          {!isSuper && stage === "New" ? (
            <p className="text-muted">This case is waiting for the super admin to assign it again.</p>
          ) : stage === "New" || stage === "Assigned" ? (
            <div className="space-y-8">
              {stage === "Assigned" && (
                <form action={updateCase} className="space-y-4">
                  {hidden("verify")}
                  <h2 className="text-xl font-bold">2. Verification</h2>
                  {g.verification_status && (
                    <p className="rounded-lg bg-wash-strong px-3 py-2 text-sm text-ink">
                      <strong>{g.assigned_to}</strong> has sent the field report: <strong>{g.verification_status === "Approved" ? "deserving" : "not deserving"}</strong>. It is filled in below. Check it, add the approved amount and save to decide.
                    </p>
                  )}
                  <fieldset>
                    <legend className="text-sm font-medium text-ink">Result</legend>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {["Approved", "Rejected"].map((r) => (
                        <label key={r} className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line-strong font-medium text-ink has-checked:border-ink has-checked:bg-wash-strong">
                          <input type="radio" name="result" value={r} required defaultChecked={g.verification_status === r} className="size-5 accent-green" />{r}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div><Label htmlFor="verification_note">Verification comments (the applicant can see these)</Label><textarea id="verification_note" name="verification_note" rows={3} required defaultValue={g.verification_note} className={inputCls} /></div>
                  <div><Label htmlFor="amount_approved">Approved amount (Rs.), only when approving</Label><input id="amount_approved" name="amount_approved" inputMode="decimal" className={inputCls} /></div>
                  {note}
                  <PBtn className={`${btnCls} w-full sm:w-auto`}>Save verification</PBtn>
                </form>
              )}
              {isSuper && <form action={updateCase} className={`space-y-4 ${stage === "Assigned" ? "border-t border-line pt-6" : ""}`}>
                {hidden("assign")}
                <h2 className="text-xl font-bold">{stage === "Assigned" ? "Change the assigned person" : "1. Assign the case"}</h2>
                <div>
                  <Label htmlFor="assigned_user">Staff member</Label>
                  <select id="assigned_user" name="assigned_user" defaultValue={g.assigned_user ?? ""} className={inputCls}>
                    <option value="">— someone else (write the name below) —</option>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.name} · {roleLabel(p.role)}</option>)}
                  </select>
                </div>
                <div><Label htmlFor="assigned_to">Or another person&apos;s name (not needed when a staff member is chosen)</Label><input id="assigned_to" name="assigned_to" defaultValue={g.assigned_user ? "" : g.assigned_to} className={inputCls} /></div>
                <div><Label htmlFor="assigned_contact">Contact number shown to the applicant (a staff member&apos;s own phone is used if you leave this empty)</Label><input id="assigned_contact" name="assigned_contact" inputMode="tel" defaultValue={g.assigned_contact} className={inputCls} /></div>
                <PBtn className={`${stage === "Assigned" ? btn2Cls : btnCls} w-full sm:w-auto`}>{stage === "Assigned" ? "Update person" : "Assign case"}</PBtn>
              </form>}
            </div>
          ) : stage === "Under Process" ? (
            <form action={updateCase} className="space-y-4">
              <input type="hidden" name="id" value={g.id} />
              <h2 className="text-xl font-bold">3. Under process / working</h2>
              <p className="text-muted">Save progress while the work goes on. Mark it completed when the help has been given.</p>
              {note}
              <div className="grid gap-3 sm:flex">
                <PBtn name="step" value="progress" className={btn2Cls}>Save progress</PBtn>
                <ConfirmStep />
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">4. {stage === "Rejected" ? "Rejected and closed" : stage === "Completed" ? "Completed" : "Closed"}</h2>
              <p className="text-muted">This case is finished.{!isSuper && " The super admin can put it on the website."}</p>
              {isSuper && (
                <form action={updateCase}>
                  {hidden("reopen")}
                  <ConfirmButton message="Reopen this case? It goes back to the first stage." className={`${btn2Cls} w-full sm:w-auto`}>Reopen case</ConfirmButton>
                </form>
              )}
            </div>
          )}
        </Card>

        <Card className="self-start">
          <h2 className="mb-2 text-xl font-bold">Case details</h2>
          <dl>
            {fact("Stage", <Badge value={stage} />)}
            {g.assigned_to && fact("Assigned to", g.assigned_to)}
            {g.assigned_contact && fact("Their contact", g.assigned_contact)}
            {g.verification_status && fact("Verification", <Badge value={g.verification_status} />)}
            {g.verification_note && fact("Verification comments", g.verification_note)}
            {((g.verification_photos as string[] | null)?.length || g.verification_location) ? <div className="border-t border-line py-3"><VerifyEvidenceView id={g.id} photos={g.verification_photos as string[] | null} location={g.verification_location as string | null} /></div> : null}
            {g.amount_approved !== null && fact("Amount approved", rs(g.amount_approved))}
            {g.decision_note && fact("Message to applicant", g.decision_note)}
            {fact("Name", g.name)}{fact("Father / husband", g.father_name)}{fact("CNIC", g.cnic)}
            {fact("Date of birth", dmy(g.dob))}{fact("Gender", g.gender)}{fact("Mobile", g.mobile)}{fact("Email", g.email)}
            {fact("Address", g.address)}{fact("Amount required", rs(g.amount_required))}
            {fact("Applied on", dmyKarachi(g.created_at))}{g.assigned_at && fact("Case assigned on", dmyKarachi(g.assigned_at))}{g.completed_at && fact("Completed on", dmyKarachi(g.completed_at))}
          </dl>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="text-xl font-bold">Case history</h2>
        <p className="mt-1 text-sm text-muted">Every step on this case, newest first.</p>
        <ol className="mt-4 space-y-0">
          {[...(events ?? []).map((e) => ({ key: e.id, at: e.at, title: CASE_EVENT_TEXT[e.kind] ?? e.kind, by: e.actor_name, note: e.note })),
            { key: "applied", at: g.created_at, title: CASE_EVENT_TEXT.applied, by: g.name, note: "" }].map((e) => (
            <li key={e.key} className="relative border-s-2 border-line ps-4 pb-4 last:pb-0">
              <span className="absolute -start-[7px] top-1.5 size-3 rounded-full bg-ink" aria-hidden />
              <p className="font-semibold text-ink">{e.title}</p>
              <p className="text-sm text-muted">{dmyTimeKarachi(e.at)}{e.by && <> · {e.by}</>}</p>
              {e.note && <p className="mt-1 break-words text-sm text-ink-soft">{e.note}</p>}
            </li>
          ))}
        </ol>
      </Card>

      {hasCosts && (
        <Card className="mt-6">
          <h2 className="text-xl font-bold">Case cost ledger</h2>
          <p className="mt-1 text-muted">Dr is money spent on this case. Cr is money returned or a correction. Every line is also written to the cash book: a cost is money out (Credit), a refund is money in (Debit).</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([["Approved amount", g.amount_approved === null ? "—" : rs(g.amount_approved)], ["Total cost so far", rs(costs.total)], ["Remaining", g.amount_approved === null ? "—" : rs(Number(g.amount_approved) - costs.total)]] as const).map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-wash p-4"><p className="text-sm text-muted">{l}</p><p className={`mt-1 break-words font-display text-2xl font-semibold ${l === "Remaining" && g.amount_approved !== null && Number(g.amount_approved) - costs.total < 0 ? "text-danger" : "text-ink"}`}>{v}</p></div>
            ))}
          </div>
          {stageNow === "Under Process" && (
            <form action={addCaseCost} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <input type="hidden" name="id" value={g.id} />
              <div><Label htmlFor="kind">Type</Label><select id="kind" name="kind" className={inputCls}><option value="cost">Cost spent (Dr)</option><option value="refund">Refund / correction (Cr)</option></select></div>
              <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={todayKarachi()} max={todayKarachi()} className={inputCls} /></div>
              <div className="lg:col-span-2"><Label htmlFor="details">Details</Label><input id="details" name="details" required placeholder="e.g. Medicines bought from the pharmacy" className={inputCls} /></div>
              <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="decimal" required className={inputCls} /></div>
              <div className="sm:col-span-2 lg:col-span-5"><PBtn className={`${btnCls} w-full sm:w-auto`}>Add to ledger and cash book</PBtn></div>
            </form>
          )}
          <div className="mt-5">
            <Table head={["Date", "Details", "Dr", "Cr", "Total"]} empty={costs.lines.length ? undefined : "No cost has been added yet."}>
              {costs.lines.map((c, i) => (
                <tr key={i}>
                  <Td className="whitespace-nowrap">{isoDmy(c.date)}</Td><Td className="break-words">{c.details}</Td>
                  <Td className="whitespace-nowrap">{c.debit ? rs(c.debit) : "—"}</Td><Td className="whitespace-nowrap">{c.credit ? rs(c.credit) : "—"}</Td>
                  <Td className="whitespace-nowrap font-medium">{rs(c.total)}</Td>
                </tr>
              ))}
              {costs.lines.length > 0 && (
                <tr className="bg-wash font-semibold"><Td>Total</Td><Td /><Td className="whitespace-nowrap">{rs(costs.debit)}</Td><Td className="whitespace-nowrap">{rs(costs.credit)}</Td><Td className="whitespace-nowrap">{rs(costs.total)}</Td></tr>
              )}
            </Table>
          </div>
        </Card>
      )}

      {stageNow === "Completed" && isSuper && (
        <Card className="mt-6">
          <h2 className="text-xl font-bold">Our Work page and PDF progress report</h2>
          <p className="mt-1 text-muted">Add the project details, photos and videos, then tick <strong>On air</strong>. The case appears on the Our Work page with a downloadable PDF report: beneficiary name, CNIC as <span dir="ltr">3520******567</span>, applied date, assigned date, the assigned person and their number, the verification report and comments.</p>
          <form action={saveProject} className="mt-5 space-y-5">
            <input type="hidden" name="id" value={g.id} />
            <div className="rounded-2xl border border-line p-4">
              <h3 className="text-lg font-semibold text-ink">1. Verification (comes from the field report)</h3>
              <p className="mt-1 text-sm text-muted">The photos and the place were added by the member who visited. You decide if the public may see them. They are shown by default. They show the applicant&apos;s home, so untick them if the family did not agree.</p>
              {((g.verification_photos as string[] | null)?.length || g.verification_location)
                ? <div className="mt-3"><VerifyEvidenceView id={g.id} photos={g.verification_photos as string[] | null} location={g.verification_location as string | null} /></div>
                : <p className="mt-3 text-sm text-muted">The member did not add photos or a place.</p>}
              {(g.verification_photos as string[] | null)?.length ? <label className="mt-3 flex min-h-11 items-start gap-3 font-medium text-ink"><input type="checkbox" name="show_verification_photos" defaultChecked={g.show_verification_photos !== false} className="mt-0.5 size-6 shrink-0 accent-green" /><span>Show the verification photos on Our Work and in the PDF</span></label> : null}
              {g.verification_location ? <label className="mt-2 flex min-h-11 items-start gap-3 font-medium text-ink"><input type="checkbox" name="show_verification_location" defaultChecked={g.show_verification_location !== false} className="mt-0.5 size-6 shrink-0 accent-green" /><span>Show the place (Google Maps) on Our Work and in the PDF</span></label> : null}
            </div>
            <h3 className="text-lg font-semibold text-ink">2. Project completion (title, details, photos, videos)</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div><Label htmlFor="title_en">Project title (English) *</Label><input id="title_en" name="title_en" required defaultValue={bi("title").en || `${g.help_type ?? "Charity"} project`} className={inputCls} /></div>
              <div><Label htmlFor="title_ur">Project title (اردو)</Label><input id="title_ur" name="title_ur" defaultValue={bi("title").ur} dir="rtl" lang="ur" className={inputCls} /></div>
              <div><Label htmlFor="summary_en">Short summary (English)</Label><input id="summary_en" name="summary_en" defaultValue={bi("summary").en} className={inputCls} /></div>
              <div><Label htmlFor="summary_ur">Short summary (اردو)</Label><input id="summary_ur" name="summary_ur" defaultValue={bi("summary").ur} dir="rtl" lang="ur" className={inputCls} /></div>
              <div><Label htmlFor="location_en">Place (English)</Label><input id="location_en" name="location_en" defaultValue={bi("location").en} className={inputCls} /></div>
              <div><Label htmlFor="location_ur">Place (اردو)</Label><input id="location_ur" name="location_ur" defaultValue={bi("location").ur} dir="rtl" lang="ur" className={inputCls} /></div>
              <div><Label htmlFor="detail_en">Project details (English)</Label><textarea id="detail_en" name="detail_en" rows={6} defaultValue={bi("detail").en} className={inputCls} /></div>
              <div><Label htmlFor="detail_ur">Project details (اردو)</Label><textarea id="detail_ur" name="detail_ur" rows={6} defaultValue={bi("detail").ur} dir="rtl" lang="ur" className={inputCls} /></div>
            </div>
            <div><Label htmlFor="youtube_id">YouTube video link (optional)</Label><input id="youtube_id" name="youtube_id" dir="ltr" placeholder="https://youtu.be/…" defaultValue={work?.youtube_id ? `https://youtu.be/${work.youtube_id}` : ""} className={inputCls} /></div>
            <div><span className="text-sm font-medium text-ink">Photos and videos of the project</span><p className="text-sm text-muted">The first photo is the cover.</p><MediaListField name="media" defaultValue={(work?.media as { type: "image" | "video"; url: string }[]) ?? []} /></div>
            <div className="grid gap-3 rounded-2xl bg-wash p-4">
              <label className="flex min-h-11 items-start gap-3 font-medium text-ink"><input type="checkbox" name="on_air" defaultChecked={g.on_air} className="mt-0.5 size-6 shrink-0 accent-green" /><span>On air: show this case on the website (Our Work)<span className="block text-sm font-normal text-muted">Untick to take it off the website again.</span></span></label>
              <label className="flex min-h-11 items-start gap-3 font-medium text-ink"><input type="checkbox" name="show_ledger" defaultChecked={g.show_ledger} className="mt-0.5 size-6 shrink-0 accent-green" /><span>Show cost ledger in the public report<span className="block text-sm font-normal text-muted">The Date, Details, Dr, Cr and Total table becomes public.</span></span></label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PBtn className={`${btnCls} w-full sm:w-auto`}>Save</PBtn>
              {g.on_air && work && <Link href={`/en/work/${work.id}`} target="_blank" className={`${btn2Cls} w-full sm:w-auto`}>View on website</Link>}
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
