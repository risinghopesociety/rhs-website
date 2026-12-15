import Link from "next/link";
import { Label, btn2Cls, btnCls, inputCls, rs } from "@/components/admin/ui";
import { PBtn } from "@/components/Busy";
import { NotesCounter } from "@/components/admin/NotesCounter";

/** One voucher screen laid out like an accounts program: title band, voucher no / date / cash in hand,
    the entry area, Urdu narration, currency notes and a Save · Clear · Print · Close bar. */
export function VoucherShell({ title, subtitle, action, voucherNo, date, maxDate, cashLabel, cash, openPrefix, closeHref, printHref, notes = true, saveLabel = "Save", children }: {
  title: string; subtitle: string; action: (fd: FormData) => void | Promise<void>; voucherNo: string; date: string; maxDate: string;
  cashLabel: string; cash: number; openPrefix: string; closeHref: string; printHref?: string | null; notes?: boolean; saveLabel?: string; children: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <form action="/admin/cashbook/voucher/find" className="mb-3 flex max-w-md items-end gap-2">
        <input type="hidden" name="prefix" value={openPrefix} />
        <div className="min-w-0 flex-1"><Label htmlFor="findno">Open a saved voucher</Label><input id="findno" name="no" required inputMode="numeric" placeholder={`${openPrefix}-000001 or 1`} className={inputCls} /></div>
        <button className={`${btn2Cls} shrink-0`}>Open</button>
      </form>

      <form action={action} className="card-flat overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line bg-ink px-4 py-3 text-white sm:px-6"><h2 className="font-display text-xl font-semibold !text-white">{title}</h2><p className="text-sm text-white/75">{subtitle}</p></div>
        <div className="space-y-5 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><Label htmlFor="vno">Voucher no.</Label><input id="vno" value={voucherNo} readOnly aria-readonly className={`${inputCls} bg-wash font-semibold`} dir="ltr" /></div>
            <div><Label htmlFor="date">Voucher date</Label><input id="date" name="date" type="date" required defaultValue={date} max={maxDate} className={inputCls} /></div>
            <div><span className="mb-1.5 block text-sm font-medium text-danger">{cashLabel}</span><p className="flex h-12 items-center justify-end rounded-lg border border-line bg-wash px-3 font-display text-lg font-semibold text-ink">{rs(cash)}</p></div>
          </div>
          {children}
          <div><Label htmlFor="narration_ur">Narration in Urdu (optional)</Label><textarea id="narration_ur" name="narration_ur" dir="rtl" lang="ur" rows={2} maxLength={300} className={`${inputCls} !h-auto py-2`} /></div>
          {notes && <NotesCounter />}
        </div>
        <div className="sticky bottom-0 z-10 grid grid-cols-2 gap-2 border-t border-line bg-wash p-3 sm:flex sm:flex-wrap sm:px-6">
          <PBtn className={`${btnCls} sm:min-w-28`}>{saveLabel}</PBtn>
          <button type="reset" className={`${btn2Cls} sm:min-w-28`}>Clear</button>
          {printHref ? <a href={printHref} target="_blank" rel="noopener" className={`${btn2Cls} sm:min-w-28`}>Print last</a> : <span className={`${btn2Cls} cursor-not-allowed opacity-40 sm:min-w-28`} aria-disabled>Print</span>}
          <Link href={closeHref} className={`${btn2Cls} sm:min-w-28`}>Close</Link>
        </div>
      </form>
    </div>
  );
}
