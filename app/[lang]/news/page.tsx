import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/PageHeader";
import { ReadMoreCards } from "@/components/ReadMoreCards";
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
      <section className="container-x py-14 sm:py-20">
        {news.length === 0 ? (
          <Empty>{t(L.empty, lang)}</Empty>
        ) : (
          <ReadMoreCards
            variant="news"
            readMore={t(L.more, lang)}
            close={t(UI.common.close, lang)}
            items={news.map((n) => ({
              id: n.id,
              title: t(n.title, lang),
              text: t(n.body, lang),
              tag: n.tag ? t(n.tag, lang) : t(UI.nav.news, lang),
              meta: fmt.format(new Date(n.published_on)),
              image: optimize(n.image_url, { w: 700 }),
              large: optimize(n.image_url, { w: 1200 }),
            }))}
          />
        )}
      </section>
    </>
  );
}
