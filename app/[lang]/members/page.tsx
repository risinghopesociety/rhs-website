import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RegisterForm, VerifyForm } from "@/components/MemberForms";
import { PageHeader } from "@/components/PageHeader";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

const L = {
  lead: { en: "Join Rising Hope Society, or check your membership and donation record.", ur: "رائزنگ ہوپ سوسائٹی میں شامل ہوں، یا اپنی رکنیت اور عطیات کا ریکارڈ دیکھیں۔" } as Bi,
  joinTitle: { en: "Become a member", ur: "ممبر بنیں" } as Bi,
  joinText: { en: "Fill in the form. RHS reviews every registration and will contact you.", ur: "فارم بھریں۔ آر ایچ ایس ہر رجسٹریشن کا جائزہ لیتی ہے اور آپ سے رابطہ کرے گی۔" } as Bi,
  verifyTitle: { en: "Verify your membership", ur: "اپنی رکنیت کی تصدیق کریں" } as Bi,
  verifyText: { en: "Enter your CNIC and date of birth to see your status and donation record.", ur: "اپنا شناختی کارڈ نمبر اور تاریخ پیدائش لکھ کر اپنی حیثیت اور عطیات کا ریکارڈ دیکھیں۔" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.members, lang) } : {};
}

export default async function MembersPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <>
      <PageHeader title={t(UI.nav.members, lang)} lead={t(L.lead, lang)} />
      <div className="container-x grid gap-14 py-14 sm:py-20 lg:grid-cols-[1.25fr_0.75fr] lg:gap-20">
        <section aria-labelledby="join">
          <h2 id="join" className="text-3xl font-semibold sm:text-4xl">{t(L.joinTitle, lang)}</h2>
          <p className="mb-8 mt-3 max-w-xl">{t(L.joinText, lang)}</p>
          <RegisterForm lang={lang} />
        </section>
        <section id="verify" aria-labelledby="verify-h" className="scroll-mt-28 self-start rounded-[1.75rem] border border-line bg-wash/50 p-7 lg:sticky lg:top-28">
          <h2 id="verify-h" className="text-3xl font-semibold">{t(L.verifyTitle, lang)}</h2>
          <p className="mb-6 mt-3">{t(L.verifyText, lang)}</p>
          <VerifyForm lang={lang} />
        </section>
      </div>
    </>
  );
}
