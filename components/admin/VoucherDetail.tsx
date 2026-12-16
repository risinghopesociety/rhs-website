import Link from "next/link";
import { notFound } from "next/navigation";
import { requestVoucherChange, superCancelVoucher, superChangeDebitLines, superChangeVoucher } from "@/app/admin/(panel)/cashbook/voucher-actions";
import { Badge, Card, Flash, H1, Label, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PBtn } from "@/components/Busy";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { dmyTimeKarachi } from "@/lib/case-ledger";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { KIND_TITLE, VOUCHER_COLS, caseLabels, loadLines, loadRefs, voucherSubject, type Voucher } from "@/lib/vouchers";
import { redirect } from "next/navigation";

const SCREEN_TITLE = { payment: "Debit Voucher", receipt: "Credit Voucher", transfer: "Journal Voucher" } as const;
export const SCREEN = { payment: "/admin/cashbook/issue", receipt: "/admin/donations", transfer: "/admin/cashbook/transfer" } as const;

/** A saved voucher shown inside the screen it was entered on: the facts, print, and edit / remove. */
export async function VoucherDetail({ id, ok, error }: { id: string; ok?: string; error?: string }) {
  const staff = await getStaff();
  if (!staff?.role || !(hasModule(staff as never, "cashbook") || hasModule(staff as never, "donations"))) redirect("/admin?e=forbidden");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await createClient();
  const { data } = await db.from("vouchers").select(VOUCHER_COLS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const v = data as Voucher;
  const lines = await loadLines(db, id);
  const [{ accName, headName }, cases, log, reqs] = await Promise.all([
    loadRefs(db), caseLabels(db, [v, ...lines]),
    db.from("voucher_log").select("id, at, actor_name, action, reason, before, after").eq("voucher_id", id).order("at"),
    db.from("voucher_requests").select("id, action, proposed, reason, status, requested_name, requested_at, decision_note").eq("voucher_id", id).order("requested_at", { ascending: false }),
  ]);
  const isSuper = staff.role === "super_admin";
  const canAsk = !isSuper && hasModule(staff as never, "cashbook");
  const multi = lines.length > 1;
  const changeable = v.status === "Active" && !multi;
  const thank = v.kind === "receipt" && v.status === "Active" && v.donation_id
    ? !!(await db.from("charity_donations").select("member_id").eq("id", v.donation_id).maybeSingle()).data?.member_id : false;
  const pending = (reqs.data ?? []).some((r) => r.status === "Pending");
  const fact = (l: string, val: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="shrink-0 text-muted">{l}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{val || "—"}</dd></div>
  );
  const editFields = (
    <>
      <input type="hidden" name="id" value={v.id} />
      <div><Label htmlFor="date">Date</Label><input id="date" name="date" type="date" required defaultValue={v.voucher_date} max={todayKarachi()} className={inputCls} /></div>
      <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required defaultValue={String(Number(v.amount))} className={inputCls} /></div>
      <div className="sm:col-span-2"><Label htmlFor="details">Details</Label><input id="details" name="details" required={v.kind !== "receipt"} minLength={v.kind === "receipt" ? 0 : 2} maxLength={200} defaultValue={v.details} className={inputCls} /></div>
      {(v.kind === "payment" || v.kind === "receipt") && <div className="sm:col-span-2"><Label htmlFor="party">{v.kind === "receipt" ? "Received from" : "Paid to"}</Label><input id="party" name="party" maxLength={120} defaultValue={v.party} className={inputCls} /></div>}
      {v.kind === "transfer" && <input type="hidden" name="party" value={v.party} />}
      <div className="sm:col-span-2"><Label htmlFor="reason">Reason for the change</Label><input id="reason" name="reason" required minLength={5} maxLength={300} className={inputCls} /></div>
    </>
  );

  return (
    <>
      <Link href={SCREEN[v.kind]} className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← New {SCREEN_TITLE[v.kind]}</Link>
      <H1 sub={SCREEN_TITLE[v.kind]}><span dir="ltr">{v.voucher_no}</span></H1>
      <Flash ok={ok} error={error} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="self-start">
          <div className="flex items-start justify-between gap-3"><p className="font-display text-3xl font-semibold text-ink">{rs(v.amount)}</p><Badge value={v.status} /></div>
          <dl className="mt-3">
            {fact("Date", dmy(v.voucher_date))}
            {fact(v.kind === "receipt" ? "Received from" : v.kind === "transfer" ? "Accounts" : "Paid to", v.party)}
            {fact("For", multi ? `${lines.length} lines` : voucherSubject(v, headName, cases))}
            {fact("Details", v.details)}
            {fact(v.kind === "transfer" ? "From account" : v.kind === "receipt" ? "Received in" : "Paid from", accName.get(v.account_id))}
            {v.to_account_id && fact("To account", accName.get(v.to_account_id))}
            {v.narration_ur && fact("Narration in Urdu", <span dir="rtl" lang="ur">{v.narration_ur}</span>)}
            {v.notes && fact("Currency notes", Object.entries(v.notes).map(([d, n]) => `${d}'s × ${n}`).join(", "))}
            {v.status === "Cancelled" && fact("Cancelled because", v.cancel_reason)}
          </dl>
          {lines.length > 1 && (
            <div className="mt-4 overflow-hidden rounded-xl border border-line">
              <p className="border-b border-line bg-wash px-3 py-2 text-sm font-medium text-muted">Lines</p>
              <ul className="divide-y divide-line">
                {lines.map((l) => (
                  <li key={l.id} className="flex items-start gap-3 px-3 py-2.5 text-sm">
                    <span className="w-5 shrink-0 text-muted">{l.line_no}</span>
                    <span className="min-w-0 flex-1"><span className="block break-words font-medium text-ink">{l.grant_id ? `Case ${cases.get(l.grant_id)?.crn ?? ""} - ${cases.get(l.grant_id)?.name ?? ""}` : headName.get(l.head_id ?? "") ?? ""}</span><span className="block break-words text-muted">{l.narration}</span></span>
                    <span className="shrink-0 font-semibold">{rs(l.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
            <a href={`/admin/cashbook/voucher/${v.id}/pdf`} target="_blank" rel="noopener" className={btnCls}>Print voucher</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Rising Hope Society\n${v.voucher_no} · ${dmy(v.voucher_date)}\nAmount: ${rs(v.amount)}${v.party ? `\n${v.party}` : ""}${v.status === "Cancelled" ? "\n(Cancelled)" : ""}`)}`} target="_blank" rel="noopener" className={btn2Cls}>Send on WhatsApp</a>
            <Link href={SCREEN[v.kind]} className={btn2Cls}>New voucher</Link>
            {thank && <Link href={`/admin/donations/thank/${v.donation_id}`} className={btn2Cls}>Thank you</Link>}
          </div>
          {v.kind === "receipt" && v.status === "Active" && <p className="mt-3 text-sm text-muted">Changing or removing a receipt also changes the donation record. The member's validity date is not recalculated; if needed, correct it from the member's page.</p>}
        </Card>

        <div className="space-y-6">
          {multi && v.status === "Active" && isSuper && (
            <Card>
              <h2 className="text-xl font-bold">Edit this voucher</h2>
              <p className="mt-1 text-sm text-muted">Change the date, party, or the narration and amount of any line. To pay a different case or head, remove this voucher and make a new one.</p>
              <form action={superChangeDebitLines} className="mt-3 space-y-4">
                <input type="hidden" name="id" value={v.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label htmlFor="mdate">Date</Label><input id="mdate" name="date" type="date" required defaultValue={v.voucher_date} max={todayKarachi()} className={inputCls} /></div>
                  <div><Label htmlFor="mparty">Paid to</Label><input id="mparty" name="party" maxLength={120} defaultValue={v.party} className={inputCls} /></div>
                </div>
                <ul className="space-y-3">
                  {lines.map((l) => (
                    <li key={l.id} className="rounded-xl border border-line p-3">
                      <input type="hidden" name="line_no" value={l.line_no} />
                      <p className="mb-2 text-sm font-medium text-muted">Line {l.line_no} · {l.grant_id ? `Case ${cases.get(l.grant_id)?.crn ?? ""}` : headName.get(l.head_id ?? "") ?? ""}</p>
                      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
                        <input name="narration" required minLength={2} maxLength={200} defaultValue={l.narration} aria-label={`Narration of line ${l.line_no}`} className={inputCls} />
                        <input name="amount" required inputMode="numeric" defaultValue={String(Number(l.amount))} aria-label={`Amount of line ${l.line_no}`} className={inputCls} />
                      </div>
                    </li>
                  ))}
                </ul>
                <div><Label htmlFor="mreason">Reason for the change</Label><input id="mreason" name="reason" required minLength={5} maxLength={300} className={inputCls} /></div>
                <PBtn className={`${btnCls} w-full sm:w-auto`}>Save change</PBtn>
              </form>
              <form action={superCancelVoucher} className="mt-6 border-t border-line pt-4">
                <input type="hidden" name="id" value={v.id} />
                <Label htmlFor="creason">Remove this voucher</Label>
                <input id="creason" name="reason" required minLength={5} maxLength={300} placeholder="Reason for removing" className={inputCls} />
                <ConfirmButton message={`Remove ${v.voucher_no}? Opposite entries will be added to the cash book.`} className={`${btn2Cls} mt-3 w-full !text-danger sm:w-auto`}>Remove voucher</ConfirmButton>
              </form>
            </Card>
          )}
          {multi && v.status === "Active" && canAsk && (
            <Card>
              <h2 className="text-xl font-bold">Need a correction?</h2>
              {pending ? <p className="mt-3 rounded-lg bg-wash-strong px-3 py-2 text-ink">A request is waiting for the super admin.</p> : (
                <form action={requestVoucherChange} className="mt-3">
                  <input type="hidden" name="action" value="cancel" /><input type="hidden" name="id" value={v.id} />
                  <Label htmlFor="creason">Ask to remove this voucher</Label>
                  <input id="creason" name="reason" required minLength={5} maxLength={300} placeholder="Reason" className={inputCls} />
                  <PBtn className={`${btn2Cls} mt-3 w-full sm:w-auto`}>Send remove request</PBtn>
                </form>
              )}
            </Card>
          )}
          {changeable && isSuper && (
            <Card>
              <h2 className="text-xl font-bold">Change this voucher</h2>
              <form action={superChangeVoucher} className="mt-3 grid gap-4 sm:grid-cols-2">{editFields}<div className="sm:col-span-2"><PBtn className={`${btnCls} w-full sm:w-auto`}>Save change</PBtn></div></form>
              <form action={superCancelVoucher} className="mt-6 border-t border-line pt-4">
                <input type="hidden" name="id" value={v.id} />
                <Label htmlFor="creason">Remove this voucher</Label>
                <input id="creason" name="reason" required minLength={5} maxLength={300} placeholder="Reason for removing" className={inputCls} />
                <ConfirmButton message={`Remove ${v.voucher_no}? Opposite entries will be added to the cash book.`} className={`${btn2Cls} mt-3 w-full !text-danger sm:w-auto`}>Remove voucher</ConfirmButton>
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
                  <Label htmlFor="creason">Ask to remove this voucher</Label>
                  <input id="creason" name="reason" required minLength={5} maxLength={300} placeholder="Reason" className={inputCls} />
                  <PBtn className={`${btn2Cls} mt-3 w-full sm:w-auto`}>Send remove request</PBtn>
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
