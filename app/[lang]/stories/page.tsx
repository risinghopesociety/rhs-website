import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Empty, PageHeader } from "@/components/PageHeader";
import { getStories } from "@/lib/cms";
import { optimize } from "@/lib/media";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  lead: { en: "Stories from the families and volunteers behind our work.", ur: "ہمارے کام سے جڑے خاندانوں اور رضاکاروں کی کہانیاں۔" } as Bi,
  empty: { en: "No stories yet. Check back soon.", ur: "ابھی کوئی کہانی نہیں۔ جلد دوبارہ دیکھیں۔" } as Bi,
  more: { en: "Read the story", ur: "کہانی پڑھیں" } as Bi,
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
          <ul className="grid gap-x-10 gap-y-14 lg:grid-cols-2">
            {stories.map((s, i) => (
              <li key={s.id} className={i === 0 ? "lg:col-span-2" : undefined}>
                <article className={i === 0 ? "grid gap-8 lg:grid-cols-2 lg:items-center" : undefined}>
                  {s.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={optimize(s.image_url, { w: 1000 })}
                      alt=""
                      loading={i === 0 ? "eager" : "lazy"}
                      className={`w-full rounded-2xl object-cover ${i === 0 ? "aspect-[4/3]" : "mb-5 aspect-[16/10]"}`}
                    />
                  )}
                  <div>
                    <h2 className={`font-semibold ${i === 0 ? "text-[1.75rem]" : "text-xl"}`}>{t(s.title, lang)}</h2>
                    <details className="group mt-4">
                      <summary className="cursor-pointer list-none font-semibold text-green group-open:hidden">{t(L.more, lang)}</summary>
                      <p className="whitespace-pre-line">{t(s.body, lang)}</p>
                    </details>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
