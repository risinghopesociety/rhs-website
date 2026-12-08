import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FacebookIcon, InstagramIcon, Mail, MapPin, MessageCircle, Phone, YoutubeIcon } from "@/components/icons";
import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";
import { getSite } from "@/lib/cms";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "Write to us and we will reply.", ur: "ہمیں لکھیں، ہم جواب دیں گے۔" } as Bi,
  name: { en: "Your name", ur: "آپ کا نام" } as Bi,
  email: { en: "Your email", ur: "آپ کی ای میل" } as Bi,
  optional: { en: "optional", ur: "اختیاری" } as Bi,
  message: { en: "Message", ur: "پیغام" } as Bi,
  send: { en: "Send message", ur: "پیغام بھیجیں" } as Bi,
  sending: { en: "Sending…", ur: "بھیجا جا رہا ہے…" } as Bi,
  reach: { en: "Get in touch", ur: "رابطہ کریں" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.common.contactUs, lang) } : {};
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const site = await getSite();

  const item = (Icon: typeof Mail, children: React.ReactNode) => (
    <li className="flex items-start gap-4">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-wash text-ink">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="pt-2 text-ink">{children}</span>
    </li>
  );

  const social = [
    { href: site.whatsapp && `https://wa.me/${site.whatsapp}`, label: "WhatsApp", Icon: MessageCircle },
    { href: site.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: site.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: site.youtube, label: "YouTube", Icon: YoutubeIcon },
  ].filter((x) => x.href);

  return (
    <>
      <PageHeader title={t(UI.common.contactUs, lang)} lead={t(L.lead, lang)} />
      <section className="container-x grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h2 className="font-semibold">{t(L.reach, lang)}</h2>
          <ul className="mt-6 space-y-5">
            {t(site.location, lang).trim() && item(MapPin, t(site.location, lang))}
            {site.phone && item(Phone, <a href={`tel:${site.phone.replace(/\s|-/g, "")}`} dir="ltr" className="hover:text-green">{site.phone}</a>)}
            {site.email && item(Mail, <a href={`mailto:${site.email}`} dir="ltr" className="break-all hover:text-green">{site.email}</a>)}
          </ul>
          <ul className="mt-8 flex flex-wrap gap-3">
            {social.map(({ href, label, Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="flex size-12 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-wash">
                  <Icon className="size-5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-8">
          <ContactForm
            lang={lang}
            labels={{
              name: t(L.name, lang), email: t(L.email, lang), optional: t(L.optional, lang),
              message: t(L.message, lang), send: t(L.send, lang), sending: t(L.sending, lang),
            }}
          />
        </div>
      </section>
    </>
  );
}
