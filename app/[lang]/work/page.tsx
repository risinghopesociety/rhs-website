import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/PageHeader";
import { getWorks } from "@/lib/cms";
import { optimize } from "@/lib/media";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "A record of what we have done, with photos and videos.", ur: "ہمارے کیے گئے کام کا ریکارڈ، تصاویر اور ویڈیوز کے ساتھ۔" } as Bi,
  empty: { en: "Our work will appear here soon.", ur: "ہمارا کام جلد یہاں نظر آئے گا۔" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.work, lang) } : {};
}

export default async function WorkPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const works = await getWorks();

  return (
    <>
      <PageHeader title={t(UI.nav.work, lang)} lead={t(L.lead, lang)} />
      <section className="container-x py-14 sm:py-20">
        {works.length === 0 ? (
          <Empty>{t(L.empty, lang)}</Empty>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {works.map((w) => (
              <li key={w.id}>
                <Link href={`/${lang}/work/${w.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-wash">
                  {w.cover_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimize(w.cover_url, { w: 800 })} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  )}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-6 pt-20 text-white">
                    <span className="block font-display text-xl font-semibold">{t(w.title, lang)}</span>
                    {w.summary && <span className="mt-1 block text-[0.95rem] text-white/80">{t(w.summary, lang)}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
