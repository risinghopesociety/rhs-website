import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCase } from "../actions";
import { Badge, Card, Flash, H1, Label, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { WRITE_MEMBERS, can, requireStaff } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export default async function CasePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireStaff(["super_admin", "finance", "viewer"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: g } = await (await createClient()).from("grant_requests").select("*").eq("id", id).maybeSingle();
  if (!g) notFound();
  const writable = can(staff.role, WRITE_MEMBERS);

  const fact = (l: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="text-muted">{l}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{v || "—"}</dd></div>
  );

  return (
    <>
      <Link href="/admin/help" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← All requests</Link>
      <H1 sub={g.help_type ?? ""}>{g.crn}</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <h2 className="mb-2 text-xl font-bold">Applicant</h2>
          <dl>
            {fact("Status", <Badge value={g.status} />)}
            {g.decision && fact("Decision", <Badge value={g.decision} />)}
            {fact("Name", g.name)}{fact("Father / husband", g.father_name)}{fact("CNIC", g.cnic)}
            {fact("Date of birth", dmy(g.dob))}{fact("Gender", g.gender)}{fact("Mobile", g.mobile)}{fact("Email", g.email)}
            {fact("Address", g.address)}{fact("Amount required", rs(g.amount_required))}
            {g.amount_approved !== null && fact("Amount approved", rs(g.amount_approved))}
            {fact("Submitted", dmy(g.created_at))}
          </dl>
        </Card>
        <Card className="self-start">
          <h2 className="text-xl font-bold">{writable ? "Review" : "Review (read only)"}</h2>
          {writable ? (
            <form action={updateCase} className="mt-5 space-y-4">
              <input type="hidden" name="id" value={g.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="status">Status</Label>
                  <select id="status" name="status" defaultValue={g.status} className={inputCls}><option>New</option><option>Assigned</option><option>Closed</option></select></div>
                <div><Label htmlFor="decision">Decision</Label>
                  <select id="decision" name="decision" defaultValue={g.decision} className={inputCls}><option value="">Not decided</option><option>Approved</option><option>Rejected</option></select></div>
              </div>
              <div><Label htmlFor="amount_approved">Approved amount (Rs.)</Label><input id="amount_approved" name="amount_approved" inputMode="decimal" defaultValue={g.amount_approved ?? ""} className={inputCls} /></div>
              <div><Label htmlFor="decision_note">Note shown to the applicant</Label><textarea id="decision_note" name="decision_note" rows={3} defaultValue={g.decision_note} className={inputCls} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="assigned_to">Assigned to</Label><input id="assigned_to" name="assigned_to" defaultValue={g.assigned_to} className={inputCls} /></div>
                <div><Label htmlFor="assigned_contact">Their contact</Label><input id="assigned_contact" name="assigned_contact" defaultValue={g.assigned_contact} className={inputCls} /></div>
              </div>
              <div><Label htmlFor="verification_status">Field verification</Label><input id="verification_status" name="verification_status" defaultValue={g.verification_status} placeholder="e.g. Verified, Pending visit" className={inputCls} /></div>
              <div><Label htmlFor="verification_note">Internal verification note (not shown to the applicant)</Label><textarea id="verification_note" name="verification_note" rows={3} defaultValue={g.verification_note} className={inputCls} /></div>
              <PBtn className={btnCls}>Save</PBtn>
            </form>
          ) : <p className="mt-3 text-muted">Your role can view requests but not change them.</p>}
        </Card>
      </div>
    </>
  );
}
