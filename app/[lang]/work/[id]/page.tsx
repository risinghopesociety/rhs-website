import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarIcon, MapPin, PhotosIcon, PlayIcon, X } from "@/components/icons";
import { ShareButton, WorkGallery } from "@/components/WorkGallery";
import { PageHeader } from "@/components/PageHeader";
import { getWork } from "@/lib/cms";
import { CaseReportCard } from "@/components/CaseReportCard";
import { loadCaseReport } from "@/lib/case-report";
import { optimize } from "@/lib/media";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  about: { en: "Project completion: about this work", ur: "منصوبے کی تکمیل: اس کام کے بارے میں" } as Bi,
  gallery: { en: "Project completion: photos", ur: "منصوبے کی تکمیل: تصاویر" } as Bi,
  photos: { en: "photos", ur: "تصاویر" } as Bi,
  videos: { en: "videos", ur: "ویڈیوز" } as Bi,
  share: { en: "Share", ur: "شیئر کریں" } as Bi,
  copied: { en: "Link copied", ur: "لنک کاپی ہو گیا" } as Bi,
  prev: { en: "Previous photo", ur: "پچھلی تصویر" } as Bi,
  next: { en: "Next photo", ur: "اگلی تصویر" } as Bi,
};

export async function generateStaticParams() {
  return []; // pages are built on first visit, then cached and refreshed (ISR)
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; id: string }> }): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLocale(lang)) return {};
  const w = await getWork(id);
  return w ? { title: t(w.title, lang), description: w.summary ? t(w.summary, lang) : undefined } : {};
}

export default async function WorkDetail({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const work = await getWork(id);
  if (!work) notFound();

  const report = work.grant_id ? await loadCaseReport(work.grant_id, work.id) : null;
  const images = work.media.filter((m) => m.type === "image");
  if (!images.length && work.cover_url) images.push({ type: "image", url: work.cover_url });
  const videos = work.media.filter((m) => m.type === "video");
  const videoCount = videos.length + (work.youtube_id ? 1 : 0);
  const detail = work.detail ? t(work.detail, lang) : work.summary ? t(work.summary, lang) : "";
  const chips = [
    work.location && { Icon: MapPin, text: t(work.location, lang) },
    work.happened_on && { Icon: CalendarIcon, text: work.happened_on.slice(0, 4) },
    images.length > 0 && { Icon: PhotosIcon, text: `${images.length} ${t(L.photos, lang)}` },
    videoCount > 0 && { Icon: PlayIcon, text: `${videoCount} ${t(L.videos, lang)}` },
  ].filter((c) => !!c);
  const closeLink = (
    <Link href={`/${lang}/work`} className="inline-flex h-12 items-center gap-2 rounded-lg border border-ink bg-white px-6 font-medium text-ink hover:bg-wash">
      <X className="size-4" />{t(UI.common.close, lang)}
    </Link>
  );
  const card = "rounded-2xl border border-line p-5 sm:p-7";

  return (
    <>
      <PageHeader title={t(work.title, lang)} />
      <section className="container-x max-w-5xl space-y-6 py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-2">
            {chips.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2 rounded-full bg-wash-strong px-4 py-1.5 text-sm font-medium text-ink"><Icon className="size-4" />{text}</li>
            ))}
          </ul>
          {closeLink}
        </div>

        {work.youtube_id && (
          <div className="aspect-video overflow-hidden rounded-2xl bg-ink">
            <iframe src={`https://www.youtube-nocookie.com/embed/${work.youtube_id}?rel=0`} title={t(work.title, lang)} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen loading="lazy" className="size-full border-0" />
          </div>
        )}
        {videos.map((m) => <video key={m.url} src={optimize(m.url)} controls preload="metadata" className="aspect-video w-full rounded-2xl bg-ink" />)}

        {detail && (
          <div className={card}>
            <h2 className="!text-lg">{t(L.about, lang)}</h2>
            <p className="mt-3 whitespace-pre-line break-words">{detail}</p>
          </div>
        )}
        {report && <CaseReportCard lang={lang} report={report} pdfHref={`/${lang}/work/${work.id}/report`} workId={work.id} />}
        {images.length > 0 && (
          <div className={card}>
            <h2 className="mb-4 !text-lg">{t(L.gallery, lang)} ({images.length})</h2>
            <WorkGallery
              title={t(work.title, lang)}
              close={t(UI.common.close, lang)}
              prev={t(L.prev, lang)}
              next={t(L.next, lang)}
              photos={images.map((m) => ({ thumb: optimize(m.url, { w: 700 }), full: optimize(m.url, { w: 1600 }) }))}
            />
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <ShareButton title={t(work.title, lang)} label={t(L.share, lang)} copied={t(L.copied, lang)} />
          {closeLink}
        </div>
      </section>
    </>
  );
}
