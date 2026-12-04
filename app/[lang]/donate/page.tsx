import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WhatsappIcon3D as MessageCircle } from "@/components/Icons3D";
import { CopyButton } from "@/components/CopyButton";
import { Empty, PageHeader } from "@/components/PageHeader";
import { ButtonLink } from "@/components/ui";
import { getBanks, getDonate, getSite } from "@/lib/cms";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const L = {
  title: { en: "Account title", ur: "اکاؤنٹ کا نام" } as Bi,
  no: { en: "Account number", ur: "اکاؤنٹ نمبر" } as Bi,
  iban: { en: "IBAN", ur: "آئی بین" } as Bi,
  branch: { en: "Branch", ur: "برانچ" } as Bi,
  copy: { en: "Copy", ur: "کاپی" } as Bi,
  copied: { en: "Copied", ur: "کاپی ہو گیا" } as Bi,
  slip: { en: "Send slip on WhatsApp", ur: "رسید واٹس ایپ پر بھیجیں" } as Bi,
  record: { en: "Check your donation record", ur: "اپنا عطیہ ریکارڈ دیکھیں" } as Bi,
  work: { en: "See our work", ur: "ہمارا کام دیکھیں" } as Bi,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.donate, lang) } : {};
}

export default async function DonatePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [d, banks, site] = await Promise.all([getDonate(), getBanks(), getSite()]);
  const base = `/${lang}`;
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Assalam-u-Alaikum, I want to donate to Rising Hope Society.")}`;

  const row = (label: Bi, value: string) => (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line py-3 first:border-t-0">
      <dt className="text-muted">{t(label, lang)}</dt>
      <dd className="flex items-center gap-3 font-medium text-ink" dir="ltr">
        <span className="break-all">{value}</span>
        <CopyButton value={value} label={t(L.copy, lang)} doneLabel={t(L.copied, lang)} />
      </dd>
    </div>
  );

  return (
    <>
      <PageHeader title={t(d.heading, lang)} lead={t(d.subheading, lang)} />

      <section className="container-x py-14 sm:py-20">
        {banks.length === 0 ? (
          <Empty>{t(d.noBanks, lang)}</Empty>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {banks.map((b) => (
              <article key={b.id} className="rounded-[1.5rem] border border-line bg-surface card-gloss p-7">
                <h2 className="text-2xl font-semibold">{b.bank_name}</h2>
                <dl className="mt-4">
                  {row(L.title, b.account_title)}
                  {row(L.no, b.account_no)}
                  {b.iban ? row(L.iban, b.iban) : null}
                  {b.branch ? row(L.branch, b.branch) : null}
                </dl>
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-4 rounded-[1.5rem] bg-green-wash p-7">
          <p className="min-w-60 flex-1 text-ink">{t(d.detail, lang)}</p>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 gloss rounded-xl bg-green px-6 py-3.5 font-semibold text-white hover:bg-green-deep"
          >
            <MessageCircle className="size-5" aria-hidden />
            {t(L.slip, lang)}
          </a>
        </div>
      </section>

      <section className="bg-surface py-14 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <h2 className="text-4xl font-semibold">{t(d.areasHeading, lang)}</h2>
            <p className="mt-4 max-w-md text-lg">{t(d.areasText, lang)}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href={`${base}/members`} variant="ghost">{t(L.record, lang)}</ButtonLink>
              <ButtonLink href={`${base}/work`} variant="ghost">{t(L.work, lang)}</ButtonLink>
            </div>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {d.areas.map((a, i) => (
              <li key={i} className="py-5">
                <h3 className="text-xl font-semibold">{t(a.title, lang)}</h3>
                <p className="mt-1">{t(a.text, lang)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
