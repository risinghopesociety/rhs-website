import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon3D as ArrowLeft } from "@/components/Icons3D";
import { PageHeader } from "@/components/PageHeader";
import { getWork } from "@/lib/cms";
import { optimize } from "@/lib/media";
import { UI, isLocale, t } from "@/lib/i18n";

export const revalidate = 300;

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

  return (
    <>
      <PageHeader title={t(work.title, lang)} lead={work.summary ? t(work.summary, lang) : undefined} />
      <section className="container-x py-12 sm:py-16">
        <Link href={`/${lang}/work`} className="mb-8 inline-flex items-center gap-2 font-medium text-green hover:text-green-deep">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t(UI.nav.work, lang)}
        </Link>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {work.media.map((m, i) => (
            <li key={i} className="overflow-hidden rounded-2xl bg-wash">
              {m.type === "video" ? (
                <video src={optimize(m.url)} controls preload="metadata" className="aspect-video w-full bg-ink object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={optimize(m.url, { w: 900 })} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
