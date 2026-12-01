import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpForm, HelpStatusForm } from "@/components/HelpForms";
import { PageHeader } from "@/components/PageHeader";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

const L = {
  lead: { en: "Tell us what you need. Every request is reviewed.", ur: "ہمیں بتائیں آپ کو کیا چاہیے۔ ہر درخواست کا جائزہ لیا جاتا ہے۔" } as Bi,
  applyTitle: { en: "Apply for help", ur: "امداد کے لیے درخواست دیں" } as Bi,
  applyText: { en: "Fill in the form. If you already have an open case, we will show you its number.", ur: "فارم بھریں۔ اگر آپ کا کیس پہلے سے کھلا ہے تو ہم اس کا نمبر بتا دیں گے۔" } as Bi,
  trackTitle: { en: "Track your case", ur: "اپنے کیس کی صورتحال دیکھیں" } as Bi,
  trackText: { en: "Enter your CNIC and date of birth to see where your request stands.", ur: "اپنا شناختی کارڈ نمبر اور تاریخ پیدائش لکھ کر دیکھیں کہ آپ کی درخواست کس مرحلے پر ہے۔" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.help, lang) } : {};
}

export default async function HelpPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <>
      <PageHeader title={t(UI.nav.help, lang)} lead={t(L.lead, lang)} />
      <div className="container-x grid gap-14 py-14 sm:py-20 lg:grid-cols-[1.25fr_0.75fr] lg:gap-20">
        <section aria-labelledby="apply">
          <h2 id="apply" className="text-3xl font-semibold sm:text-4xl">{t(L.applyTitle, lang)}</h2>
          <p className="mb-8 mt-3 max-w-xl">{t(L.applyText, lang)}</p>
          <HelpForm lang={lang} />
        </section>
        <section id="track" aria-labelledby="track-h" className="scroll-mt-28 self-start rounded-[1.75rem] border border-line bg-wash/50 p-7 lg:sticky lg:top-28">
          <h2 id="track-h" className="text-3xl font-semibold">{t(L.trackTitle, lang)}</h2>
          <p className="mb-6 mt-3">{t(L.trackText, lang)}</p>
          <HelpStatusForm lang={lang} />
        </section>
      </div>
    </>
  );
}
