import { Download } from "@/components/icons";
import { isoDmy } from "@/lib/case-ledger";
import type { CaseReport } from "@/lib/case-report";
import { t, type Bi, type Locale } from "@/lib/i18n";

const b = (en: string, ur: string): Bi => ({ en, ur });
const L = {
  title: b("Case report", "کیس رپورٹ"),
  beneficiary: b("Beneficiary", "مستفید"),
  name: b("Name", "نام"),
  cnic: b("CNIC", "شناختی کارڈ"),
  help: b("Type of help", "امداد کی قسم"),
  approved: b("Amount approved", "منظور شدہ رقم"),
  timeline: b("Case timeline", "کیس کی تفصیل"),
  applied: b("Applied on", "درخواست کی تاریخ"),
  assignedOn: b("Case assigned on", "کیس تفویض ہونے کی تاریخ"),
  assignedTo: b("Assigned to", "کیس جن کو دیا گیا"),
  phone: b("Contact number", "رابطہ نمبر"),
  completed: b("Completed on", "مکمل ہونے کی تاریخ"),
  verification: b("Verification report", "تصدیقی رپورٹ"),
  result: b("Result", "نتیجہ"),
  comments: b("Comments of the assigned member", "متعلقہ ممبر کے تبصرے"),
  ledger: b("Cost ledger", "اخراجات کا کھاتا"),
  date: b("Date", "تاریخ"), details: b("Details", "تفصیل"),
  total: b("Total", "کل"), totalCost: b("Total cost", "کل خرچ"),
  pdf: b("Download PDF report", "PDF رپورٹ ڈاؤن لوڈ کریں"),
  approvedWord: b("Approved", "منظور"),
};
const num = (n: number) => Math.round(n).toLocaleString("en-US");

/** The public report of a finished case: beneficiary, timeline, verification and (when staff allow it) the cost ledger. */
export function CaseReportCard({ lang, report, pdfHref }: { lang: Locale; report: CaseReport; pdfHref: string }) {
  const card = "rounded-2xl border border-line p-5 sm:p-7";
  const fact = (label: Bi, value: React.ReactNode) => value ? (
    <div className="flex flex-col gap-0.5 border-t border-line py-3 first:border-t-0 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-muted">{t(label, lang)}</dt><dd className="min-w-0 break-words font-medium text-ink sm:text-end">{value}</dd>
    </div>
  ) : null;
  const rs = (n: number) => `${lang === "ur" ? "روپے" : "Rs."} ${num(n)}`;
  const l = report.ledger;
  return (
    <div className="space-y-6">
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="!text-lg">{t(L.title, lang)}</h2>
          <a href={pdfHref} download className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep sm:w-auto"><Download className="size-4" aria-hidden />{t(L.pdf, lang)}</a>
        </div>
        <h3 className="mt-5 !text-base">{t(L.beneficiary, lang)}</h3>
        <dl className="mt-1">
          {fact(L.name, report.beneficiary.name)}
          {fact(L.cnic, <span dir="ltr">{report.beneficiary.cnic}</span>)}
          {fact(L.help, t(report.beneficiary.helpType, lang))}
          {report.amountApproved !== null && fact(L.approved, rs(report.amountApproved))}
        </dl>
        <h3 className="mt-6 !text-base">{t(L.timeline, lang)}</h3>
        <dl className="mt-1">
          {fact(L.applied, <span dir="ltr">{report.appliedOn}</span>)}
          {fact(L.assignedOn, <span dir="ltr">{report.assignedOn}</span>)}
          {fact(L.assignedTo, report.assignedTo)}
          {report.assignedContact && fact(L.phone, <a href={`tel:${report.assignedContact.replace(/[\s-]/g, "")}`} dir="ltr" className="underline">{report.assignedContact}</a>)}
          {fact(L.completed, <span dir="ltr">{report.completedOn}</span>)}
        </dl>
      </div>

      {(report.verificationStatus || report.verificationNote) && (
        <div className={card}>
          <h2 className="!text-lg">{t(L.verification, lang)}</h2>
          <dl className="mt-2">{fact(L.result, report.verificationStatus && (report.verificationStatus === "Approved" ? t(L.approvedWord, lang) : report.verificationStatus))}</dl>
          {report.verificationNote && (
            <div className="mt-3 rounded-lg border border-dashed border-ink/30 bg-wash px-4 py-3">
              <p className="text-sm font-semibold text-ink">📝 {t(L.comments, lang)}</p>
              <p dir="auto" className="mt-1 whitespace-pre-wrap break-words text-ink">{report.verificationNote}</p>
            </div>
          )}
        </div>
      )}

      {l && (
        <div className={card}>
          <h2 className="!text-lg">{t(L.ledger, lang)}</h2>
          <ul className="mt-3 divide-y divide-line" dir="ltr">
            {l.lines.map((c, i) => (
              <li key={i} className="py-3">
                <div className="flex items-start justify-between gap-3"><p className="min-w-0 break-words font-medium text-ink" dir="auto">{c.details}</p><span className="shrink-0 text-sm text-muted">{isoDmy(c.date)}</span></div>
                <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-muted">Dr</dt><dd className="font-semibold">{c.debit ? num(c.debit) : "—"}</dd></div>
                  <div><dt className="text-muted">Cr</dt><dd className="font-semibold">{c.credit ? num(c.credit) : "—"}</dd></div>
                  <div><dt className="text-muted">{t(L.total, lang)}</dt><dd className="font-semibold">{num(c.total)}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <div dir="ltr" className="mt-2 rounded-xl bg-green-wash px-4 py-3">
            <p className="font-bold text-ink">{t(L.totalCost, lang)}: <span className="text-green">{rs(l.total)}</span></p>
            <p className="text-sm text-muted">Dr {num(l.debit)} · Cr {num(l.credit)}</p>
          </div>
        </div>
      )}
    </div>
  );
}
