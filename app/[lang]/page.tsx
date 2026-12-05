import { notFound } from "next/navigation";
import { ArrowRight, Smartphone, ServiceCamera, ServiceCard, ServiceHeart, ServiceLifebuoy, ServiceShield, type IconType } from "@/components/icons";
import Link from "next/link";
import { HeroSlider } from "@/components/HeroSlider";
import { ButtonLink } from "@/components/ui";
import { getAppVersion, getHome, getSite } from "@/lib/cms";
import { UI, isLocale, t } from "@/lib/i18n";
import type { Service } from "@/lib/content";

const icons: Record<Service["icon"], IconType> = {
  card: ServiceCard,
  shield: ServiceShield,
  lifebuoy: ServiceLifebuoy,
  heart: ServiceHeart,
  camera: ServiceCamera,
};

export const revalidate = 300;

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [home, site, app] = await Promise.all([getHome(), getSite(), getAppVersion()]);
  const hasApp = Boolean(app?.apk_url || site.androidApkUrl);
  const base = `/${lang}`;

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="container-x relative grid items-center gap-12 py-10 sm:py-14 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-20">
          <div>
            <p className="text-sm font-semibold text-green">{t(site.motto, lang)}</p>
            <h1 className="mt-3 text-[1.75rem] font-bold sm:text-[2.5rem] sm:leading-[1.15]">{t(home.hero.title, lang)}</h1>
            <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">{t(home.hero.text, lang)}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {home.hero.ctas.map((c) => (
                <ButtonLink key={c.href} href={base + c.href} variant={c.variant === "secondary" ? "secondary" : c.variant}>
                  {t(c.label, lang)}
                </ButtonLink>
              ))}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[34rem]">
            <HeroSlider
              slides={home.slides.map((s) => ({ image: s.image, title: t(s.title, lang), caption: t(s.caption, lang) }))}
              labels={{
                prev: t(UI.common.prev, lang),
                next: t(UI.common.next, lang),
                pause: t(UI.common.pause, lang),
                play: t(UI.common.play, lang),
                heading: t(home.slidesHeading, lang),
              }}
            />
          </div>
        </div>
      </section>

      {/* PURPOSE */}
      <section className="py-12 sm:py-16">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div>
            <p className="text-sm font-semibold text-green">{t(home.purpose.label, lang)}</p>
            <h2 className="mt-2 text-[1.75rem] font-bold sm:text-[2rem]">{t(home.purpose.heading, lang)}</h2>
            <p className="mt-4 max-w-2xl text-base sm:text-lg">{t(home.purpose.text, lang)}</p>
            <ul className="mt-8 flex flex-wrap gap-3">
              {home.purpose.badges.map((b, idx) => (
                <li key={idx} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink">
                  {t(b, lang)}
                </li>
              ))}
            </ul>
          </div>
          <aside className="self-start rounded-2xl bg-wash p-6 sm:p-8">
            <h3 className="text-xl font-semibold">{t(home.purpose.noteTitle, lang)}</h3>
            <p className="mt-3 text-ink-soft">{t(home.purpose.noteText, lang)}</p>
          </aside>
        </div>
      </section>

      {/* SERVICES */}
      <section className="bg-surface py-12 sm:py-16">
        <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-sm font-semibold text-green">{t(home.services.label, lang)}</p>
            <h2 className="mt-2 text-[1.75rem] font-bold sm:text-[2rem]">{t(home.services.heading, lang)}</h2>
            <p className="mt-3 max-w-md text-base text-muted sm:text-lg">{t(home.services.text, lang)}</p>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {home.services.items.map((s) => {
              const Icon = icons[s.icon] ?? ServiceCamera;
              return (
                <li key={s.href + s.icon}>
                  <Link href={base + s.href} className="group flex items-center gap-5 py-5 sm:gap-6 sm:py-6">
                    <span className="inline-flex size-16 shrink-0 items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105">
                      <Icon className="size-16" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg font-semibold text-ink sm:text-xl">{t(s.title, lang)}</span>
                      <span className="mt-0.5 block text-sm text-muted sm:text-base">{t(s.text, lang)}</span>
                    </span>
                    <ArrowRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ANDROID APP (only when a version has been published) */}
      {hasApp && (
        <section className="pb-4">
          <div className="container-x">
            <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-surface card-flat p-6 sm:p-8">
              <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-wash-strong text-ink"><Smartphone className="size-7" aria-hidden /></span>
              <div className="min-w-60 flex-1">
                <h2 className="text-xl font-bold">{lang === "ur" ? "ہماری اینڈرائیڈ ایپ" : "Our Android app"}</h2>
                <p className="mt-1">{lang === "ur" ? "اپنے فون پر رکنیت کارڈ، عطیات اور امداد کی درخواست ایک ہی جگہ۔" : "Your membership card, donations and help requests, right on your phone."}</p>
              </div>
              <ButtonLink href={`${base}/app`} variant="primary">{t(UI.common.installApp, lang)}</ButtonLink>
            </div>
          </div>
        </section>
      )}

      {/* CLOSING */}
      <section className="py-12 sm:py-16">
        <div className="container-x">
          <div className="rounded-2xl bg-wash px-6 py-12 text-center sm:px-16 sm:py-16">
            <h2 className="mx-auto max-w-2xl text-[1.75rem] font-bold sm:text-[2rem]">{t(home.closing.heading, lang)}</h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted sm:text-lg">{t(home.closing.text, lang)}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <ButtonLink href={`${base}/donate`} variant="primary">{t(UI.nav.donate, lang)}</ButtonLink>
              <ButtonLink href={`${base}/members`} variant="secondary">
                {t(UI.nav.members, lang)}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
