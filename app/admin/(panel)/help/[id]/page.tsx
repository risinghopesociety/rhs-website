import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCase } from "../actions";
import { Badge, Card, Flash, H1, Label, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ConfirmStep } from "@/components/admin/ConfirmStep";
import { stageOf } from "@/lib/case-stage";
import { WRITE_MEMBERS, can, requireStaff } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { assignableStaff, roleLabel } from "@/lib/admin/staff";
import { PBtn } from "@/components/Busy";

export default async function CasePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireStaff(["super_admin", "finance", "viewer"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: g } = await (await createClient()).from("grant_requests").select("*").eq("id", id).maybeSingle();
  if (!g) notFound();
  const writable = can(staff.role, WRITE_MEMBERS);
  const people = writable ? await assignableStaff() : [];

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
          {!writable ? (
            <p className="text-muted">Your role can view requests but not change them.</p>
          ) : stage === "New" || stage === "Assigned" ? (
            <div className="space-y-8">
              {stage === "Assigned" && (
                <form action={updateCase} className="space-y-4">
                  {hidden("verify")}
                  <h2 className="text-xl font-bold">2. Verification</h2>
                  <fieldset>
                    <legend className="text-sm font-medium text-ink">Result</legend>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {["Approved", "Rejected"].map((r) => (
                        <label key={r} className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line-strong font-medium text-ink has-checked:border-ink has-checked:bg-wash-strong">
                          <input type="radio" name="result" value={r} required className="size-5 accent-green" />{r}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div><Label htmlFor="verification_note">Verification comments (the applicant can see these)</Label><textarea id="verification_note" name="verification_note" rows={3} required className={inputCls} /></div>
                  <div><Label htmlFor="amount_approved">Approved amount (Rs.), only when approving</Label><input id="amount_approved" name="amount_approved" inputMode="decimal" className={inputCls} /></div>
                  {note}
                  <PBtn className={`${btnCls} w-full sm:w-auto`}>Save verification</PBtn>
                </form>
              )}
              <form action={updateCase} className={`space-y-4 ${stage === "Assigned" ? "border-t border-line pt-6" : ""}`}>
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
              </form>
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
              <p className="text-muted">This case is finished.</p>
              {staff.role === "super_admin" && (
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
            {g.amount_approved !== null && fact("Amount approved", rs(g.amount_approved))}
            {g.decision_note && fact("Message to applicant", g.decision_note)}
            {fact("Name", g.name)}{fact("Father / husband", g.father_name)}{fact("CNIC", g.cnic)}
            {fact("Date of birth", dmy(g.dob))}{fact("Gender", g.gender)}{fact("Mobile", g.mobile)}{fact("Email", g.email)}
            {fact("Address", g.address)}{fact("Amount required", rs(g.amount_required))}
            {fact("Submitted", dmy(g.created_at))}
          </dl>
        </Card>
      </div>
    </>
  );
}
