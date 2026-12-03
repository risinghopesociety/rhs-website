import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/PageHeader";
import { getNews } from "@/lib/cms";
import { optimize } from "@/lib/media";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "Updates from our work in the community.", ur: "کمیونٹی میں ہمارے کام کی تازہ خبریں۔" } as Bi,
  empty: { en: "No news yet. Check back soon.", ur: "ابھی کوئی خبر نہیں۔ جلد دوبارہ دیکھیں۔" } as Bi,
  more: { en: "Read more", ur: "مزید پڑھیں" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.news, lang) } : {};
}

export default async function NewsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const news = await getNews();
  const fmt = new Intl.DateTimeFormat(lang === "ur" ? "ur-PK" : "en-GB", { dateStyle: "long" });

  return (
    <>
      <PageHeader title={t(UI.nav.news, lang)} lead={t(L.lead, lang)} />
      <section className="container-x max-w-4xl py-14 sm:py-20">
        {news.length === 0 ? (
          <Empty>{t(L.empty, lang)}</Empty>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {news.map((n) => (
              <li key={n.id} className="grid gap-5 py-8 sm:grid-cols-[11rem_1fr]">
                <time dateTime={n.published_on} className="text-muted">{fmt.format(new Date(n.published_on))}</time>
                <div>
                  <h2 className="text-2xl font-semibold sm:text-3xl">{t(n.title, lang)}</h2>
                  {n.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={optimize(n.image_url, { w: 1200 })} alt="" loading="lazy" className="mt-4 max-h-96 w-full rounded-2xl object-cover" />
                  )}
                  <details className="group mt-4">
                    <summary className="cursor-pointer list-none font-semibold text-green group-open:hidden">{t(L.more, lang)}</summary>
                    <p className="whitespace-pre-line">{t(n.body, lang)}</p>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
