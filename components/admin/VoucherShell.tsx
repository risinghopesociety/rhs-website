import Link from "next/link";
import { Label, btn2Cls, btnCls, inputCls, rs } from "@/components/admin/ui";
import { SaveConfirm } from "@/components/admin/SaveConfirm";
import { NotesCounter } from "@/components/admin/NotesCounter";

/** One voucher screen laid out like an accounts program: title band, voucher no / date / cash in hand,
    the entry area, Urdu narration, currency notes and a Save · Clear · Print · Close bar. */
const HELP: Record<string, string[]> = {
  "Debit Voucher": ["Pick the account the money comes from.", "Choose a case (help money) or the Expense head tab (office expense).", "Write what it is for and the amount, then press Add line. Add more lines if needed.", "Press Save. Check the summary and say OK.", "To see, edit or remove an old voucher press Open, pick it from the list."],
  "Credit Voucher": ["Find the member or write the donor name.", "Write the amount and how it was received.", "Press Save. Then print the receipt from the list below.", "To see, edit or remove an old receipt press Open, pick it from the list."],
  "Journal Voucher": ["Pick the account the money goes to and the account it comes from.", "Write the amount and a short reason.", "Press Save.", "To see or remove an old one press Open."],
};

export function VoucherShell({ title, subtitle, action, voucherNo, date, maxDate, cashLabel, cash, openPrefix, closeHref, printHref, notes = true, saveLabel = "Save", children }: {
  title: string; subtitle: string; action: (fd: FormData) => void | Promise<void>; voucherNo: string; date: string; maxDate: string;
  cashLabel: string; cash: number; openPrefix: string; closeHref: string; printHref?: string | null; notes?: boolean; saveLabel?: string; children: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      {HELP[title] && (
        <details className="mb-3 max-w-xl rounded-2xl border border-line bg-surface px-4 py-3">
          <summary className="min-h-8 cursor-pointer font-semibold text-ink">How to fill this page</summary>
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm text-ink-soft">{HELP[title].map((t) => <li key={t}>{t}</li>)}</ol>
        </details>
      )}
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
          <SaveConfirm title={title} className={`${btnCls} col-span-2 sm:col-span-1 sm:min-w-28`}>{saveLabel}</SaveConfirm>
          <button type="reset" className={`${btn2Cls} sm:min-w-28`}>Clear</button>
          <Link href={`/admin/cashbook/open?prefix=${openPrefix}`} className={`${btn2Cls} sm:min-w-28`}>Open</Link>
          {printHref ? <a href={printHref} target="_blank" rel="noopener" className={`${btn2Cls} sm:min-w-28`}>Print last</a> : <span className={`${btn2Cls} cursor-not-allowed opacity-40 sm:min-w-28`} aria-disabled>Print</span>}
          <Link href={closeHref} className={`${btn2Cls} sm:min-w-28`}>Close</Link>
        </div>
      </form>
    </div>
  );
}
