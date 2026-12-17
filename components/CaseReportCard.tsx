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
  caseNo: b("Case no.", "کیس نمبر"),
  part1: b("Part 1: Case summary", "حصہ 1: کیس کا خلاصہ"),
  part2: b("Part 2: Step by step timeline", "حصہ 2: مرحلہ وار ٹائم لائن"),
  part3: b("Part 3: Field verification", "حصہ 3: موقع پر تصدیق"),
  part4: b("Part 4: Funds and costs", "حصہ 4: فنڈ اور اخراجات"),
  photos: b("Photos taken during verification", "تصدیق کے دوران لی گئی تصاویر"),
  place: b("Place of the visit", "دورے کی جگہ"),
  openMap: b("Open in Google Maps", "گوگل میپ میں کھولیں"),
  projectNote: b("The finished project, its details and photos are shown below.", "مکمل شدہ منصوبہ، اس کی تفصیل اور تصاویر نیچے دی گئی ہیں۔"),
};
const STEP_UR: Record<string, string> = {
  "Application received": "درخواست موصول ہوئی",
  "Case given to a member for field verification": "کیس موقع پر تصدیق کے لیے ممبر کو دیا گیا",
  "Field verification report submitted": "موقع پر تصدیق کی رپورٹ جمع ہوئی",
  "Case approved after verification": "تصدیق کے بعد کیس منظور ہوا",
  "First payment made for the case": "کیس کے لیے پہلی ادائیگی",
  "Last payment made for the case": "کیس کے لیے آخری ادائیگی",
  "Project completed and case closed": "منصوبہ مکمل اور کیس بند",
};
const num = (n: number) => Math.round(n).toLocaleString("en-US");

/** The public report of a finished case: beneficiary, timeline, verification and (when staff allow it) the cost ledger. */
export function CaseReportCard({ lang, report, pdfHref, workId }: { lang: Locale; report: CaseReport; pdfHref: string; workId: string }) {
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
        <h3 className="mt-5 !text-base">{t(L.part1, lang)}</h3>
        <dl className="mt-1">
          {fact(L.caseNo, <span dir="ltr">{report.caseNo}</span>)}
          {fact(L.name, report.beneficiary.name)}
          {fact(L.cnic, <span dir="ltr">{report.beneficiary.cnic}</span>)}
          {fact(L.help, t(report.beneficiary.helpType, lang))}
          {report.amountApproved !== null && fact(L.approved, rs(report.amountApproved))}
        </dl>
        <h3 className="mt-6 !text-base">{t(L.part2, lang)}</h3>
        <ol className="mt-2 space-y-0 border-s-2 border-line ps-5">
          {report.timeline.map((x, i) => (
            <li key={i} className="relative pb-4 last:pb-0">
              <span className="absolute -start-[1.6rem] top-1.5 size-3 rounded-full bg-green" aria-hidden />
              <p className="text-sm text-muted" dir="ltr">{x.date}</p>
              <p className="font-medium text-ink">{lang === "ur" ? STEP_UR[x.step] ?? x.step : x.step}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted">{t(L.projectNote, lang)}</p>
      </div>

      {(report.verificationStatus || report.verificationNote) && (
        <div className={card}>
          <h2 className="!text-lg">{t(L.part3, lang)}</h2>
          <dl className="mt-2">{fact(L.assignedTo, report.assignedTo)}{fact(L.result, report.verificationStatus && (report.verificationStatus === "Approved" ? t(L.approvedWord, lang) : report.verificationStatus))}</dl>
          {report.verificationNote && (
            <div className="mt-3 rounded-lg border border-dashed border-ink/30 bg-wash px-4 py-3">
              <p className="text-sm font-semibold text-ink">📝 {t(L.comments, lang)}</p>
              <p dir="auto" className="mt-1 whitespace-pre-wrap break-words text-ink">{report.verificationNote}</p>
            </div>
          )}
          {report.verificationPhotos > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-ink">{t(L.photos, lang)}</p>
              <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Array.from({ length: report.verificationPhotos }, (_, i) => (
                  <li key={i}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/${lang}/work/${workId}/verification/${i}`} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl border border-line object-cover" /></li>
                ))}
              </ul>
            </div>
          )}
          {report.verificationLocation && (
            <a href={report.verificationLocation} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-ink bg-white px-6 font-medium text-ink hover:bg-wash sm:w-auto">{t(L.place, lang)}: {t(L.openMap, lang)}</a>
          )}
        </div>
      )}

      {l && (
        <div className={card}>
          <h2 className="!text-lg">{t(L.part4, lang)}</h2>
          {report.amountApproved !== null && <p className="mt-2 text-ink">{t(L.approved, lang)}: <span className="font-semibold">{rs(report.amountApproved)}</span></p>}
          <h3 className="mt-4 !text-base">{t(L.ledger, lang)}</h3>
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
