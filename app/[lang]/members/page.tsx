import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModeHub } from "@/components/ModeHub";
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
      <ModeHub
        options={[
          { id: "verify", hash: "verify", icon: "shield", title: t(L.verifyTitle, lang), text: t(L.verifyText, lang) },
          { id: "join", hash: "join", icon: "card", wide: true, title: t(L.joinTitle, lang), text: t(L.joinText, lang) },
        ]}
        panels={{ verify: <VerifyForm lang={lang} />, join: <RegisterForm lang={lang} /> }}
      />
    </>
  );
}
