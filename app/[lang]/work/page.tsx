import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/PageHeader";
import { WorkList } from "@/components/WorkList";
import { getWorks } from "@/lib/cms";
import { optimize } from "@/lib/media";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "A record of what we have done, with photos and videos.", ur: "ہمارے کیے گئے کام کا ریکارڈ، تصاویر اور ویڈیوز کے ساتھ۔" } as Bi,
  empty: { en: "Our work will appear here soon.", ur: "ہمارا کام جلد یہاں نظر آئے گا۔" } as Bi,
  projects: { en: "Projects", ur: "منصوبے" } as Bi,
  locations: { en: "Locations", ur: "مقامات" } as Bi,
  photos: { en: "Photos", ur: "تصاویر" } as Bi,
  videos: { en: "Videos", ur: "ویڈیوز" } as Bi,
  search: { en: "Search work history", ur: "کام کا ریکارڈ تلاش کریں" } as Bi,
  all: { en: "All", ur: "سب" } as Bi,
  view: { en: "View work history", ur: "کام کی تفصیل دیکھیں" } as Bi,
  more: { en: "Show more", ur: "مزید دکھائیں" } as Bi,
  none: { en: "No work found for your search.", ur: "آپ کی تلاش کے مطابق کوئی کام نہیں ملا۔" } as Bi,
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
          <WorkList
            labels={{
              projects: t(L.projects, lang), locations: t(L.locations, lang), photos: t(L.photos, lang), videos: t(L.videos, lang),
              search: t(L.search, lang), all: t(L.all, lang), view: t(L.view, lang), more: t(L.more, lang), none: t(L.none, lang),
            }}
            works={works.map((w) => {
              const images = w.media.filter((m) => m.type === "image");
              const cover = w.cover_url || images[0]?.url;
              return {
                id: w.id,
                href: `/${lang}/work/${w.id}`,
                title: t(w.title, lang),
                text: w.summary ? t(w.summary, lang) : w.detail ? t(w.detail, lang) : "",
                location: w.location ? t(w.location, lang) : "",
                year: w.happened_on?.slice(0, 4) ?? "",
                cover: cover ? optimize(cover, { w: 700 }) : w.youtube_id ? `https://img.youtube.com/vi/${w.youtube_id}/hqdefault.jpg` : "",
                photos: images.length || (w.cover_url ? 1 : 0),
                videos: w.media.length - images.length + (w.youtube_id ? 1 : 0),
              };
            })}
          />
        )}
      </section>
    </>
  );
}
