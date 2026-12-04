import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MailIcon3D as Mail, MapPinIcon3D as MapPin, WhatsappIcon3D as MessageCircle, PhoneIcon3D as Phone } from "@/components/Icons3D";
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
  reach: { en: "Other ways to reach us", ur: "رابطے کے دیگر طریقے" } as Bi,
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

  return (
    <>
      <PageHeader title={t(UI.common.contactUs, lang)} lead={t(L.lead, lang)} />
      <section className="container-x grid gap-14 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <ContactForm
          lang={lang}
          labels={{
            name: t(L.name, lang), email: t(L.email, lang), optional: t(L.optional, lang),
            message: t(L.message, lang), send: t(L.send, lang), sending: t(L.sending, lang),
          }}
        />
        <aside>
          <h2 className="text-3xl font-semibold">{t(L.reach, lang)}</h2>
          <ul className="mt-6 space-y-5">
            {item(MapPin, t(site.location, lang))}
            {site.phone && item(Phone, <a href={`tel:${site.phone.replace(/\s|-/g, "")}`} dir="ltr" className="hover:text-green">{site.phone}</a>)}
            {site.email && item(Mail, <a href={`mailto:${site.email}`} dir="ltr" className="break-all hover:text-green">{site.email}</a>)}
            {site.whatsapp && item(MessageCircle, <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-green">{t(UI.common.whatsapp, lang)}</a>)}
          </ul>
        </aside>
      </section>
    </>
  );
}
