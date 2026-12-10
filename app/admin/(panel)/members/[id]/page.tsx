import Link from "next/link";
import { notFound } from "next/navigation";
import { updateMember } from "../actions";
import { Badge, Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { WRITE_MEMBERS, can, requireStaff } from "@/lib/admin/auth";
import { effectiveStatus } from "@/lib/format";
import { CardActions } from "@/components/card/CardActions";
import { buildCardData } from "@/lib/card-data";
import { getSite } from "@/lib/cms";
import { isoToDmy } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export default async function MemberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireStaff(["super_admin"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = await createClient();
  const { data: m } = await db.from("members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const { data: donations } = await db.from("charity_donations").select("id, donated_on, amount, method, reference, valid_upto, days_added").eq("member_id", id).order("donated_on", { ascending: false });
  const photo = m.photo_url ? `/admin/api/photo/${m.id}` : null;   // served by our own protected route
  const writable = can(staff.role, WRITE_MEMBERS);
  const card = await buildCardData(m, await getSite());
  const shown = effectiveStatus(m.status, m.valid_upto);

  const fact = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0">
      <dt className="text-muted">{label}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{value || "—"}</dd>
    </div>
  );

  return (
    <>
      <Link href="/admin/members" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← All members</Link>
      <H1 sub={m.registration_no}>{m.full_name}</H1>
      <Flash ok={sp.ok} error={sp.error} />
      {staff.role === "super_admin" && <Link href={`/admin/members/${m.id}/edit`} className={`${btn2Cls} mb-5 w-full sm:w-auto`}>Correct member details</Link>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0 space-y-6">
          <Card>
            <div className="flex flex-wrap items-start gap-6">
              <div className="size-28 shrink-0 overflow-hidden sm:size-36 rounded-2xl bg-wash ring-1 ring-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {photo ? <img src={photo} alt={`Photo of ${m.full_name}`} className="size-full object-cover" /> : <span className="grid size-full place-items-center p-3 text-center text-sm text-muted">No photo available</span>}
              </div>
              <dl className="min-w-0 flex-1 basis-60">
                {fact("Status", <Badge value={shown} />)}
                {fact("CNIC", m.cnic)}
                {fact("Date of birth", dmy(m.dob))}
                {fact("Father / husband", m.father_name)}
                {fact("Gender", m.gender)}
                {fact("Profession", m.profession)}
                {fact("Mobile", m.mobile)}
                {fact("Email", m.email)}
                {fact("Province", m.province)}
                {fact("Address", m.address)}
                {fact("Registered", dmy(m.registered_on))}
              </dl>
            </div>
          </Card>

          <Card>
            <CardActions card={card} memberName={m.full_name} regNo={m.registration_no} membership={m.membership_type} status={shown} validUpto={isoToDmy(m.valid_upto)}
              ledger={{ cnic: m.cnic, donations: (donations ?? []).map((d) => ({ date: isoToDmy(d.donated_on), amount: Number(d.amount), method: d.method ?? undefined, reference: d.reference ?? undefined })) }} />
          </Card>

          <div>
            <h2 className="mb-3 text-xl font-bold">Donations</h2>
            <Table head={["Date", "Amount", "Method", "Days added", "Valid up to"]} empty={donations?.length ? undefined : "No donations yet."}>
              {(donations ?? []).map((d) => (
                <tr key={d.id}><Td>{dmy(d.donated_on)}</Td><Td>{rs(d.amount)}</Td><Td>{d.method ?? "—"}</Td><Td>{d.days_added ?? 0}</Td><Td>{dmy(d.valid_upto)}</Td></tr>
              ))}
            </Table>
          </div>
        </div>

        <Card className="self-start">
          <h2 className="text-xl font-bold">{writable ? "Review and update" : "Details"}</h2>
          {writable ? (
            <form action={updateMember} className="mt-5 space-y-4">
              <input type="hidden" name="id" value={m.id} />
              <div><Label htmlFor="status">Status</Label>
                <select id="status" name="status" defaultValue={m.status} className={inputCls}>
                  <option value="Underprocess">Under process</option><option value="Active">Active</option><option value="Expired">Expired</option><option value="Banned">Banned</option>
                </select></div>
              <div><Label htmlFor="membership_type">Membership type</Label>
                <input id="membership_type" name="membership_type" defaultValue={m.membership_type} required className={inputCls} /></div>
              <div><Label htmlFor="designation">Designation</Label>
                <input id="designation" name="designation" defaultValue={m.designation ?? ""} className={inputCls} /></div>
              <div><Label htmlFor="valid_upto">Valid up to</Label>
                <input id="valid_upto" name="valid_upto" type="date" defaultValue={m.valid_upto ?? ""} className={inputCls} />
                <p className="mt-1 text-sm text-muted">Donations extend this automatically. Change it by hand only to correct a mistake.</p></div>
              <div><Label htmlFor="admin_comments">Remarks (printed on the member's card)</Label>
                <textarea id="admin_comments" name="admin_comments" rows={4} defaultValue={m.admin_comments} className={inputCls} /></div>
              <PBtn className={btnCls}>Save</PBtn>
            </form>
          ) : (
            <p className="mt-3 text-muted">Your role can view members but not change them.</p>
          )}
        </Card>
      </div>
    </>
  );
}
