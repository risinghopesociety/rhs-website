import Link from "next/link";
import { decideVoucherRequest } from "../voucher-actions";
import { Badge, Card, Flash, H1, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PBtn } from "@/components/Busy";
import { requireStaff } from "@/lib/admin/auth";
import { dmyTimeKarachi } from "@/lib/case-ledger";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Change requests" };

export default async function VoucherRequests({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(["super_admin"]);
  const sp = await searchParams;
  const db = await createClient();
  const { data: reqs } = await db.from("voucher_requests").select("id, voucher_id, action, proposed, reason, status, requested_name, requested_at, decision_note").order("status", { ascending: false }).order("requested_at", { ascending: false }).limit(60);
  const ids = [...new Set((reqs ?? []).map((r) => r.voucher_id))];
  const vs = new Map<string, { voucher_no: string; voucher_date: string; amount: number; details: string }>();
  if (ids.length) for (const v of (await db.from("vouchers").select("id, voucher_no, voucher_date, amount, details").in("id", ids)).data ?? []) vs.set(v.id, v);
  const waiting = (reqs ?? []).filter((r) => r.status === "Pending");
  const done = (reqs ?? []).filter((r) => r.status !== "Pending");

  const card = (r: NonNullable<typeof reqs>[number]) => {
    const v = vs.get(r.voucher_id); const p = (r.proposed ?? {}) as { date?: string; amount?: number; details?: string };
    return (
      <li key={r.id} className="card-flat rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 font-semibold text-ink"><Link href={`/admin/cashbook/voucher/${r.voucher_id}`} className="text-green hover:underline" dir="ltr">{v?.voucher_no}</Link> · {r.action === "cancel" ? "Cancel" : "Change"}</p>
          <Badge value={r.status} />
        </div>
        <p className="text-sm text-muted">{r.requested_name} · {dmyTimeKarachi(r.requested_at)}</p>
        <p className="mt-2 break-words text-sm">Reason: {r.reason}</p>
        {v && r.action === "edit" && <p className="mt-1 break-words text-sm text-muted">Now {dmy(v.voucher_date)} · {rs(v.amount)} · {v.details}<br />Asked {dmy(p.date)} · {rs(p.amount)} · {p.details}</p>}
        {r.decision_note && <p className="mt-1 break-words text-sm text-muted">Note: {r.decision_note}</p>}
        {r.status === "Pending" && (
          <form action={decideVoucherRequest} className="mt-3 space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <input name="note" aria-label="Note" maxLength={300} placeholder="Note (optional)" className={inputCls} />
            <div className="grid grid-cols-2 gap-2">
              <button name="decision" value="approve" className={`${btnCls} !px-2`}>Approve</button>
              <ConfirmButton name="decision" value="reject" message="Reject this request?" className={`${btn2Cls} !px-2`}>Reject</ConfirmButton>
            </div>
          </form>
        )}
      </li>
    );
  };

  return (
    <>
      <Link href="/admin/cashbook" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Finance Management</Link>
      <H1 sub="Staff cannot change a saved voucher. They ask here, and nothing changes until you approve.">Voucher requests</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <h2 className="mb-3 !text-xl !font-semibold">Waiting <span className="font-normal text-muted">· {waiting.length}</span></h2>
      {waiting.length ? <ul className="mb-8 grid gap-3 xl:grid-cols-2">{waiting.map(card)}</ul> : <p className="mb-8 rounded-2xl border border-line bg-surface px-4 py-8 text-center text-muted">Nothing is waiting.</p>}
      {done.length > 0 && (<><h2 className="mb-3 !text-xl !font-semibold">Decided</h2><ul className="grid gap-3 xl:grid-cols-2">{done.map(card)}</ul></>)}
    </>
  );
}
