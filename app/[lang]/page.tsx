import { notFound } from "next/navigation";
import { ArrowRightIcon3D as ArrowRight, SmartphoneIcon3D as Smartphone, CameraIcon3D as Camera, CreditCardIcon3D as CreditCard, GiftIcon3D as HeartHandshake, SupportIcon3D as LifeBuoy, ShieldCheckIcon3D as ShieldCheck } from "@/components/Icons3D";
import Link from "next/link";
import { HeroSlider } from "@/components/HeroSlider";
import { ButtonLink } from "@/components/ui";
import { getAppVersion, getHome, getSite } from "@/lib/cms";
import { UI, isLocale, t } from "@/lib/i18n";
import type { Service } from "@/lib/content";

const icons: Record<Service["icon"], typeof Camera> = {
  card: CreditCard,
  shield: ShieldCheck,
  lifebuoy: LifeBuoy,
  heart: HeartHandshake,
  camera: Camera,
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
        <div aria-hidden className="sun-rise pointer-events-none absolute -end-40 top-10 hidden size-[46rem] lg:block">
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-gold-wash via-gold-wash/60 to-transparent" />
          <div className="absolute inset-16 rounded-full bg-gradient-to-b from-gold/25 to-transparent" />
        </div>

        <div className="container-x relative grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-24">
          <div>
            <p className="font-display text-lg text-green">{t(site.motto, lang)}</p>
            <h1 className="mt-4 text-[clamp(2.9rem,7.2vw,5.6rem)] font-semibold">{t(home.hero.title, lang)}</h1>
            <p className="mt-6 max-w-xl text-xl text-ink-soft">{t(home.hero.text, lang)}</p>
            <div className="mt-9 flex flex-wrap gap-3">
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
      <section className="py-16 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div>
            <p className="font-display text-lg text-green">{t(home.purpose.label, lang)}</p>
            <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">{t(home.purpose.heading, lang)}</h2>
            <p className="mt-6 max-w-2xl text-lg">{t(home.purpose.text, lang)}</p>
            <ul className="mt-8 flex flex-wrap gap-3">
              {home.purpose.badges.map((b, idx) => (
                <li key={idx} className="rounded-full border border-line bg-surface px-4 py-2 text-[0.95rem] font-medium text-ink">
                  {t(b, lang)}
                </li>
              ))}
            </ul>
          </div>
          <aside className="self-start rounded-[1.5rem] border-s-4 border-green bg-green-wash p-8">
            <h3 className="text-2xl font-semibold">{t(home.purpose.noteTitle, lang)}</h3>
            <p className="mt-3 text-ink-soft">{t(home.purpose.noteText, lang)}</p>
          </aside>
        </div>
      </section>

      {/* SERVICES */}
      <section className="bg-surface py-16 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="font-display text-lg text-green">{t(home.services.label, lang)}</p>
            <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">{t(home.services.heading, lang)}</h2>
            <p className="mt-5 max-w-md text-lg">{t(home.services.text, lang)}</p>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {home.services.items.map((s) => {
              const Icon = icons[s.icon] ?? Camera;
              return (
                <li key={s.href + s.icon}>
                  <Link href={base + s.href} className="group flex items-center gap-5 py-6 sm:gap-6 sm:py-7">
                    <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-wash text-ink transition-colors group-hover:bg-gold group-hover:text-ink">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-semibold text-ink sm:text-2xl">{t(s.title, lang)}</span>
                      <span className="mt-1 block text-ink-soft">{t(s.text, lang)}</span>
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
            <div className="flex flex-wrap items-center gap-5 rounded-[1.75rem] border border-line bg-surface card-gloss p-6 sm:p-8">
              <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-green-wash text-green-deep"><Smartphone className="size-7" aria-hidden /></span>
              <div className="min-w-60 flex-1">
                <h2 className="text-2xl font-semibold sm:text-3xl">{lang === "ur" ? "ہماری اینڈرائیڈ ایپ" : "Our Android app"}</h2>
                <p className="mt-1">{lang === "ur" ? "اپنے فون پر رکنیت کارڈ، عطیات اور امداد کی درخواست ایک ہی جگہ۔" : "Your membership card, donations and help requests, right on your phone."}</p>
              </div>
              <ButtonLink href={`${base}/app`} variant="primary">{t(UI.common.installApp, lang)}</ButtonLink>
            </div>
          </div>
        </section>
      )}

      {/* CLOSING */}
      <section className="py-16 sm:py-24">
        <div className="container-x">
          <div className="rounded-[2rem] bg-ink px-8 py-14 text-center sm:px-16 sm:py-20">
            <h2 className="mx-auto max-w-2xl text-4xl font-semibold text-white sm:text-5xl">{t(home.closing.heading, lang)}</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-white/75">{t(home.closing.text, lang)}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <ButtonLink href={`${base}/donate`} variant="gold">{t(UI.nav.donate, lang)}</ButtonLink>
              <ButtonLink href={`${base}/members`} variant="ghost" className="border-white/30 text-white hover:border-white hover:bg-white/10">
                {t(UI.nav.members, lang)}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
