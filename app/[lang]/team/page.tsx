import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PersonIcon } from "@/components/icons";
import { Empty, PageHeader } from "@/components/PageHeader";
import { optimize } from "@/lib/media";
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
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m) => (
              <li key={m.id} className="card-flat rounded-2xl border border-line bg-surface px-5 py-7 text-center">
                <div className="mx-auto flex size-24 items-center justify-center overflow-hidden rounded-full bg-wash-strong text-muted-soft">
                  {m.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimize(m.photo_url, { w: 260, h: 260, crop: "fill" })} alt={t(m.name, lang)} loading="lazy" className="size-full object-cover" />
                  ) : (
                    <PersonIcon className="size-9" />
                  )}
                </div>
                <h2 className="mt-4 !text-lg !font-semibold">{t(m.name, lang)}</h2>
                <p className="text-sm font-medium text-green">{t(m.role_title, lang)}</p>
                {m.bio && <p className="mt-3 text-sm break-words text-muted">{t(m.bio, lang)}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
