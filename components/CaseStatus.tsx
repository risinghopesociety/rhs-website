"use client";

import type { CaseView } from "@/lib/action-types";
import { stageOf, type CaseStage } from "@/lib/case-stage";
import { OPTIONS, f } from "@/lib/forms-i18n";
import { t, type Bi, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const b = (en: string, ur: string): Bi => ({ en, ur });

const TEXT = {
  dear: b("Dear", "محترم"),
  assignedTitle: b("Case assigned", "کیس تفویض ہو گیا"),
  congrats: b("Congratulations!", "مبارک ہو!"),
  approvedTitle: b("Case approved", "کیس منظور ہو گیا"),
  notes: b("Verification notes / comments", "تصدیقی نوٹس / تبصرے"),
  message: b("Message from our team", "ہماری ٹیم کا پیغام"),
  applied: b("Applied", "درخواست کی تاریخ"),
  approvedAmount: b("Approved", "منظور شدہ"),
  query: b("For any question, contact us:", "کسی بھی سوال کے لیے ہم سے رابطہ کریں:"),
};

// {name} and {crn} are filled in below.
const MESSAGE: Record<CaseStage, Bi> = {
  New: b("Your request {crn} has been received. Our team will contact you soon.", "آپ کی درخواست {crn} موصول ہو گئی ہے۔ ہماری ٹیم جلد آپ سے رابطہ کرے گی۔"),
  Assigned: b("Your case has been assigned to our team member {person}. Please cooperate with our team during verification.", "آپ کا کیس ہمارے ٹیم ممبر {person} کو دے دیا گیا ہے۔ تصدیق کے دوران ٹیم سے تعاون کریں۔"),
  "Under Process": b("Your request has been officially approved. Please wait for the grant; our team will contact you very soon to complete the process.", "آپ کی درخواست باقاعدہ منظور ہو گئی ہے۔ امداد کا انتظار کریں، ہماری ٹیم عمل مکمل کرنے کے لیے بہت جلد رابطہ کرے گی۔"),
  Completed: b("Case {crn} has been successfully completed and closed. Jazak Allah Khair!", "کیس {crn} کامیابی سے مکمل ہو کر بند ہو گیا ہے۔ جزاک اللہ خیر!"),
  Rejected: b("Case {crn} has been closed after rejection. Please visit our office or meet the President.", "کیس {crn} مسترد ہونے کے بعد بند کر دیا گیا ہے۔ ہمارے دفتر تشریف لائیں یا صدر سے ملیں۔"),
  Closed: b("Case {crn} has been closed. Please contact us for details.", "کیس {crn} بند کر دیا گیا ہے۔ تفصیل کے لیے ہم سے رابطہ کریں۔"),
};

const LOOK: Record<CaseStage, { box: string; dot: string; icon: string }> = {
  New: { box: "border-gold-deep/30 bg-gold-wash", dot: "bg-gold-deep", icon: "⏳" },
  Assigned: { box: "border-ok-deep/30 bg-ok-wash", dot: "bg-ok-deep", icon: "👤" },
  "Under Process": { box: "border-2 border-ok-deep bg-ok-wash", dot: "bg-ok-deep", icon: "✓" },
  Completed: { box: "border-ok-deep/30 bg-ok-wash", dot: "bg-ok-deep", icon: "🔒" },
  Rejected: { box: "border-danger/30 bg-danger/10", dot: "bg-danger", icon: "✕" },
  Closed: { box: "border-line bg-wash", dot: "bg-ink", icon: "🔒" },
};

/** One coloured card per case, with the message that matches its stage. */
export function CaseStatus({ c, lang, contact }: { c: CaseView; lang: Locale; contact?: { phone: string; email: string } }) {
  const stage = stageOf(c.status === "Completed" ? "Closed" : c.status, c.decision);
  const look = LOOK[stage];
  const approved = stage === "Under Process";
  const help = OPTIONS.help.find((o) => o.value === c.helpType)?.label[lang] ?? c.helpType;
  const money = (n: number) => `${f("rs", lang)} ${n.toLocaleString("en-PK")}`;
  const [before, after] = t(MESSAGE[stage], lang).replace("{crn}", c.crn).split("{person}");

  const note = (title: Bi, body: string) => body && (
    <div className="mt-4 rounded-lg border border-dashed border-ink/30 bg-white/70 px-4 py-3 text-start">
      <p className="text-sm font-semibold text-ink">📝 {t(title, lang)}</p>
      <p dir="auto" className="mt-1 whitespace-pre-wrap break-words text-ink">{body}</p>
    </div>
  );

  return (
    <article className={cn("rounded-2xl border px-5 py-7 text-center", look.box)}>
      <div aria-hidden className={cn("mx-auto flex size-16 items-center justify-center rounded-full text-2xl font-bold text-white", look.dot)}>{look.icon}</div>
      {approved && <p className="mt-4 font-bold text-ok-deep">🎉 {t(TEXT.congrats, lang)} 🎉</p>}
      <h3 className="mt-2 text-xl font-bold text-ink">
        {approved ? t(TEXT.approvedTitle, lang) : stage === "Assigned" ? t(TEXT.assignedTitle, lang) : <><span dir="ltr">{c.crn}</span> · {help}</>}
      </h3>
      {(approved || stage === "Assigned") && <p className="mt-2 inline-block rounded-full bg-white px-4 py-1 text-sm font-semibold text-ink"><span dir="ltr">{c.crn}</span> · {help}</p>}

      <p className="mx-auto mt-4 max-w-md text-ink">
        {t(TEXT.dear, lang)} <strong>{c.name}</strong>{lang === "ur" ? "،" : ","}<br />
        {before}
        {after !== undefined && (
          <>
            <strong>{c.assignedTo}</strong>
            {c.assignedContact && <> (<a href={`tel:${c.assignedContact}`} dir="ltr" className="font-semibold underline">{c.assignedContact}</a>)</>}
            {after}
          </>
        )}
      </p>

      {note(TEXT.notes, c.verificationNote)}
      {note(TEXT.message, c.decisionNote)}

      <p className="mt-4 text-sm text-muted">
        📅 {t(TEXT.applied, lang)}: <strong dir="ltr">{c.appliedOn}</strong> · 💰 <strong>{money(c.amountRequired)}</strong>
        {c.amountApproved !== null && <> · {t(TEXT.approvedAmount, lang)}: <strong>{money(c.amountApproved)}</strong></>}
      </p>

      {contact && (contact.phone || contact.email) && (
        <div className="mt-4 text-sm text-ink">
          <p>{t(TEXT.query, lang)}</p>
          <p className="mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1 font-semibold" dir="ltr">
            {contact.phone && <a href={`tel:${contact.phone.replace(/[\s-]/g, "")}`}>📞 {contact.phone}</a>}
            {contact.email && <a href={`mailto:${contact.email}`} className="break-all">📧 {contact.email}</a>}
          </p>
        </div>
      )}
    </article>
  );
}
