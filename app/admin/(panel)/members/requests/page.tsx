import Link from "next/link";
import { decideMemberChange } from "../[id]/edit/actions";
import { Badge, Card, Flash, H1, btn2Cls, btnCls, inputCls } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PBtn } from "@/components/Busy";
import { requireModule } from "@/lib/admin/auth";
import { dmyTimeKarachi } from "@/lib/case-ledger";
import { createClient } from "@/lib/supabase/server";

const LABEL: Record<string, string> = {
  full_name: "Full name", father_name: "Father / husband", cnic: "CNIC", dob: "Date of birth", gender: "Gender", profession: "Profession",
  mobile: "Mobile", email: "Email", province: "Province", address: "Address", membership_type: "Membership type", registered_on: "Registration date",
};

export default async function MemberRequests({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireModule("members");
  const isSuper = staff.role === "super_admin";
  const sp = await searchParams;
  const db = await createClient();
  const { data: rows } = await db.from("member_change_requests")
    .select("id, member_id, requested_by, requested_at, changes, before, reason, status, decided_at, decision_note")
    .order("requested_at", { ascending: false }).limit(60);
  const ids = [...new Set((rows ?? []).flatMap((r) => [r.member_id]))];
  const people = new Map(((ids.length ? (await db.from("members").select("id, full_name, registration_no").in("id", ids)).data : null) ?? []).map((m) => [m.id, m]));
  const byIds = [...new Set((rows ?? []).map((r) => r.requested_by))];
  const staffNames = new Map(((byIds.length ? (await db.from("profiles").select("id, full_name").in("id", byIds)).data : null) ?? []).map((p) => [p.id, p.full_name]));
  const pending = (rows ?? []).filter((r) => r.status === "Pending");
  const done = (rows ?? []).filter((r) => r.status !== "Pending").slice(0, 20);

  const card = (r: NonNullable<typeof rows>[number]) => {
    const m = people.get(r.member_id);
    const ch = (r.changes ?? {}) as Record<string, string>, bf = (r.before ?? {}) as Record<string, string>;
    return (
      <li key={r.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/admin/members/${r.member_id}`} className="break-words font-semibold text-ink underline">{m?.full_name ?? "Member"}</Link>
            <p className="text-sm text-muted">{m?.registration_no} · asked by {staffNames.get(r.requested_by) || "staff"} · {dmyTimeKarachi(r.requested_at)}</p>
          </div>
          <Badge value={r.status === "Pending" ? "Waiting" : r.status} />
        </div>
        <dl className="mt-3 divide-y divide-line rounded-xl bg-wash px-3">
          {Object.keys(ch).map((k) => (
            <div key={k} className="py-2">
              <dt className="text-sm text-muted">{LABEL[k] ?? k}</dt>
              <dd className="break-words text-sm"><span className="text-danger line-through">{bf[k] || "—"}</span> <span aria-hidden>→</span> <strong className="text-ok-deep">{ch[k] || "—"}</strong></dd>
            </div>
          ))}
        </dl>
        {r.reason && <p className="mt-2 break-words text-sm"><span className="text-muted">Reason: </span>{r.reason}</p>}
        {r.decision_note && <p className="mt-1 break-words text-sm"><span className="text-muted">Super admin: </span>{r.decision_note}</p>}
        {isSuper && r.status === "Pending" && (
          <form action={decideMemberChange} className="mt-3 space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <input name="note" placeholder="Note (optional)" aria-label="Note" className={inputCls} />
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <PBtn name="to" value="Approved" className={btnCls}>Approve</PBtn>
              <ConfirmButton name="to" value="Rejected" message="Reject this correction?" className={btn2Cls}>Reject</ConfirmButton>
            </div>
          </form>
        )}
      </li>
    );
  };

  return (
    <>
      <Link href="/admin/members" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Members</Link>
      <H1 sub={isSuper ? "Corrections that staff asked for. A member changes only after you approve." : "Your correction requests and what the super admin decided."}>Correction requests</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <h2 className="mb-3 !text-lg !font-semibold">Waiting{pending.length ? ` (${pending.length})` : ""}</h2>
      {!pending.length && <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-muted">Nothing is waiting.</p>}
      <ul className="grid gap-3 xl:grid-cols-2">{pending.map(card)}</ul>
      {done.length > 0 && (<><h2 className="mb-3 mt-8 !text-lg !font-semibold">Decided</h2><ul className="grid gap-3 xl:grid-cols-2">{done.map(card)}</ul></>)}
    </>
  );
}
