import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamCard } from "@/components/TeamCard";
import { Empty, PageHeader } from "@/components/PageHeader";
import { getTeam } from "@/lib/cms";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "The people who give their time to this work.", ur: "وہ لوگ جو اس کام کو اپنا وقت دیتے ہیں۔" } as Bi,
  empty: { en: "Team members will appear here.", ur: "ٹیم کے ارکان یہاں نظر آئیں گے۔" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.team, lang) } : {};
}

export default async function TeamPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const team = await getTeam();

  return (
    <>
      <PageHeader title={t(UI.nav.team, lang)} lead={t(L.lead, lang)} />
      <section className="container-x py-14 sm:py-20">
        {team.length === 0 ? (
          <Empty>{t(L.empty, lang)}</Empty>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {team.map((m) => (
              <li key={m.id}><TeamCard m={m} lang={lang} /></li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
