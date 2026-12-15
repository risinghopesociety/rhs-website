import Link from "next/link";
import { notFound } from "next/navigation";
import { requestVoucherChange, superCancelVoucher, superChangeVoucher } from "../../voucher-actions";
import { Badge, Card, Flash, H1, Label, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PBtn } from "@/components/Busy";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { dmyTimeKarachi } from "@/lib/case-ledger";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { KIND_TITLE, VOUCHER_COLS, caseLabels, loadRefs, voucherSubject, type Voucher } from "@/lib/vouchers";
import { redirect } from "next/navigation";

export default async function VoucherPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await getStaff();
  if (!staff?.role || !(hasModule(staff as never, "cashbook") || hasModule(staff as never, "donations"))) redirect("/admin?e=forbidden");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await createClient();
  const { data } = await db.from("vouchers").select(VOUCHER_COLS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const v = data as Voucher;
  const [{ accName, headName }, cases, log, reqs] = await Promise.all([
    loadRefs(db), caseLabels(db, [v]),
    db.from("voucher_log").select("id, at, actor_name, action, reason, before, after").eq("voucher_id", id).order("at"),
    db.from("voucher_requests").select("id, action, proposed, reason, status, requested_name, requested_at, decision_note").eq("voucher_id", id).order("requested_at", { ascending: false }),
  ]);
  const isSuper = staff.role === "super_admin";
  const canAsk = !isSuper && hasModule(staff as never, "cashbook");
  const changeable = v.status === "Active" && v.kind !== "receipt";
  const pending = (reqs.data ?? []).some((r) => r.status === "Pending");
  const fact = (l: string, val: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="shrink-0 text-muted">{l}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{val || "—"}</dd></div>
  );
  const editFields = (
    <>
      <input type="hidden" name="id" value={v.id} />
      <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={v.voucher_date} max={todayKarachi()} className={inputCls} /></div>
      <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required defaultValue={String(Number(v.amount))} className={inputCls} /></div>
      <div className="sm:col-span-2"><Label htmlFor="details">Details</Label><input id="details" name="details" required minLength={2} maxLength={200} defaultValue={v.details} className={inputCls} /></div>
      {v.kind === "payment" && <div className="sm:col-span-2"><Label htmlFor="party">Paid to</Label><input id="party" name="party" maxLength={120} defaultValue={v.party} className={inputCls} /></div>}
      {v.kind === "transfer" && <input type="hidden" name="party" value={v.party} />}
      <div className="sm:col-span-2"><Label htmlFor="reason">Reason for the change</Label><input id="reason" name="reason" required minLength={5} maxLength={300} className={inputCls} /></div>
    </>
  );

  return (
    <>
      <Link href="/admin/cashbook" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Cash book</Link>
      <H1 sub={KIND_TITLE[v.kind]}><span dir="ltr">{v.voucher_no}</span></H1>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="self-start">
          <div className="flex items-start justify-between gap-3"><p className="font-display text-3xl font-semibold text-ink">{rs(v.amount)}</p><Badge value={v.status} /></div>
          <dl className="mt-3">
            {fact("Date", dmy(v.voucher_date))}
            {fact(v.kind === "receipt" ? "Received from" : v.kind === "transfer" ? "Accounts" : "Paid to", v.party)}
            {fact("For", voucherSubject(v, headName, cases))}
            {fact("Details", v.details)}
            {fact(v.kind === "transfer" ? "From account" : v.kind === "receipt" ? "Received in" : "Paid from", accName.get(v.account_id))}
            {v.to_account_id && fact("To account", accName.get(v.to_account_id))}
            {v.status === "Cancelled" && fact("Cancelled because", v.cancel_reason)}
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
            <a href={`/admin/cashbook/voucher/${v.id}/pdf`} target="_blank" rel="noopener" className={btnCls}>Print voucher</a>
            <Link href="/admin/cashbook" className={btn2Cls}>Cash book</Link>
          </div>
          {v.kind === "receipt" && <p className="mt-3 text-sm text-muted">A receipt voucher is created by the donation and is corrected only from the donation record.</p>}
        </Card>

        <div className="space-y-6">
          {changeable && isSuper && (
            <Card>
              <h2 className="text-xl font-bold">Change this voucher</h2>
              <form action={superChangeVoucher} className="mt-3 grid gap-4 sm:grid-cols-2">{editFields}<div className="sm:col-span-2"><PBtn className={`${btnCls} w-full sm:w-auto`}>Save change</PBtn></div></form>
              <form action={superCancelVoucher} className="mt-6 border-t border-line pt-4">
                <input type="hidden" name="id" value={v.id} />
                <Label htmlFor="creason">Cancel this voucher</Label>
                <input id="creason" name="reason" required minLength={5} maxLength={300} placeholder="Reason for cancelling" className={inputCls} />
                <ConfirmButton message={`Cancel ${v.voucher_no}? Opposite entries will be added to the cash book.`} className={`${btn2Cls} mt-3 w-full !text-danger sm:w-auto`}>Cancel voucher</ConfirmButton>
              </form>
            </Card>
          )}
          {changeable && canAsk && (
            <Card>
              <h2 className="text-xl font-bold">Need a correction?</h2>
              <p className="mt-1 text-sm text-muted">A saved voucher is locked. Send a request. It changes only after the super admin approves.</p>
              {pending ? <p className="mt-3 rounded-lg bg-wash-strong px-3 py-2 text-ink">A request is waiting for the super admin.</p> : (<>
                <form action={requestVoucherChange} className="mt-3 grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="action" value="edit" />{editFields}
                  <div className="sm:col-span-2"><PBtn className={`${btnCls} w-full sm:w-auto`}>Send change request</PBtn></div>
                </form>
                <form action={requestVoucherChange} className="mt-6 border-t border-line pt-4">
                  <input type="hidden" name="action" value="cancel" /><input type="hidden" name="id" value={v.id} />
                  <Label htmlFor="creason">Ask to cancel this voucher</Label>
                  <input id="creason" name="reason" required minLength={5} maxLength={300} placeholder="Reason" className={inputCls} />
                  <PBtn className={`${btn2Cls} mt-3 w-full sm:w-auto`}>Send cancel request</PBtn>
                </form>
              </>)}
            </Card>
          )}

          {(reqs.data?.length ?? 0) > 0 && (
            <Card>
              <h2 className="text-xl font-bold">Requests</h2>
              <ul className="mt-3 divide-y divide-line">
                {reqs.data!.map((r) => (
                  <li key={r.id} className="py-3 text-sm"><p className="flex items-center justify-between gap-2"><strong>{r.action === "cancel" ? "Cancel" : "Change"} · {r.requested_name}</strong><Badge value={r.status} /></p>
                    <p className="mt-1 break-words text-muted">{dmyTimeKarachi(r.requested_at)} · {r.reason}</p>{r.decision_note && <p className="break-words text-muted">Super admin: {r.decision_note}</p>}</li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <h2 className="text-xl font-bold">History</h2>
            <ul className="mt-3 space-y-3 text-sm">
              <li><strong>Issued</strong> · {dmyTimeKarachi(v.created_at)}</li>
              {(log.data ?? []).map((l) => (
                <li key={l.id}><strong>{l.action === "cancelled" ? "Cancelled" : "Changed"}</strong> by {l.actor_name || "super admin"} · {dmyTimeKarachi(l.at)}
                  <span className="block break-words text-muted">Reason: {l.reason}</span>
                  {l.action === "changed" && l.before && l.after && <span className="block break-words text-muted">Was {rs((l.before as { amount: number }).amount)} · {(l.before as { details: string }).details} — now {rs((l.after as { amount: number }).amount)} · {(l.after as { details: string }).details}</span>}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
