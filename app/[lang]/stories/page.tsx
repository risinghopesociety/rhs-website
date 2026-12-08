import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/PageHeader";
import { ReadMoreCards } from "@/components/ReadMoreCards";
import { getStories } from "@/lib/cms";
import { optimize } from "@/lib/media";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "Stories from the families and volunteers behind our work.", ur: "ہمارے کام سے جڑے خاندانوں اور رضاکاروں کی کہانیاں۔" } as Bi,
  empty: { en: "No stories yet. Check back soon.", ur: "ابھی کوئی کہانی نہیں۔ جلد دوبارہ دیکھیں۔" } as Bi,
  more: { en: "Read more", ur: "مزید پڑھیں" } as Bi,
  place: { en: "Khairpur Tamewali", ur: "خیرپور ٹامے والی" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.stories, lang) } : {};
}

export default async function StoriesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const stories = await getStories();

  return (
    <>
      <PageHeader title={t(UI.nav.stories, lang)} lead={t(L.lead, lang)} />
      <section className="container-x py-14 sm:py-20">
        {stories.length === 0 ? (
          <Empty>{t(L.empty, lang)}</Empty>
        ) : (
          <ReadMoreCards
            variant="story"
            readMore={t(L.more, lang)}
            close={t(UI.common.close, lang)}
            items={stories.map((s) => ({
              id: s.id,
              title: t(s.title, lang),
              text: t(s.body, lang),
              tag: s.category ? t(s.category, lang) : t(UI.common.community, lang),
              meta: s.location ? t(s.location, lang) : t(L.place, lang),
              image: optimize(s.image_url, { w: 700 }),
              large: optimize(s.image_url, { w: 1200 }),
            }))}
          />
        )}
      </section>
    </>
  );
}
