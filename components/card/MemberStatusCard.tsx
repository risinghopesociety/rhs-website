import { t, type Bi, type Locale } from "@/lib/i18n";
import { statusLabel } from "@/lib/forms-i18n";
import { cn } from "@/lib/utils";

const b = (en: string, ur: string): Bi => ({ en, ur });

/** Shown instead of a card while the membership request is still being reviewed, or if it was rejected (same two cases as the old portal). */
export function MemberStatusCard({ lang, name, status, contact, children }: { lang: Locale; name: string; status: string; contact: { phone: string; email: string }; children?: React.ReactNode }) {
  const rejected = status.toLowerCase() === "rejected";
  const title = b("Membership status", "ممبرشپ کی حیثیت");
  const body = rejected
    ? b("Your membership request is currently {s}. Please visit our office or contact us for further information.", "آپ کی ممبرشپ کی درخواست اس وقت {s} ہے۔ مزید معلومات کے لیے ہمارے دفتر آئیں یا ہم سے رابطہ کریں۔")
    : b("Your membership request is currently {s}. Our team is reviewing your application. You will be contacted after approval.", "آپ کی ممبرشپ کی درخواست اس وقت {s} ہے۔ ہماری ٹیم آپ کی درخواست کا جائزہ لے رہی ہے۔ منظوری کے بعد آپ سے رابطہ کیا جائے گا۔");
  const [before, after] = t(body, lang).split("{s}");
  return (
    <section className={cn("rounded-2xl border px-5 py-7 text-center", rejected ? "border-danger/30 bg-danger/10" : "border-gold-deep/30 bg-gold-wash")} aria-live="polite">
      <div aria-hidden className={cn("mx-auto flex size-16 items-center justify-center rounded-full text-2xl font-bold text-white", rejected ? "bg-danger" : "bg-gold-deep")}>{rejected ? "✕" : "⏳"}</div>
      <h3 className="mt-3 text-xl font-bold text-ink">{t(title, lang)}: {statusLabel(status, lang)}</h3>
      <p className="mx-auto mt-3 max-w-md text-ink">
        {lang === "ur" ? "محترم" : "Dear"} <strong>{name}</strong>{lang === "ur" ? "،" : ","}<br />
        {before}<strong>{statusLabel(status, lang)}</strong>{after}
      </p>
      {(contact.phone || contact.email) && (
        <p className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold text-ink" dir="ltr">
          {contact.phone && <a href={`tel:${contact.phone.replace(/[\s-]/g, "")}`}>📞 {contact.phone}</a>}
          {contact.email && <a href={`mailto:${contact.email}`} className="break-all">📧 {contact.email}</a>}
        </p>
      )}
      {children && <div className="mt-5 grid gap-3 sm:flex sm:justify-center">{children}</div>}
    </section>
  );
}
