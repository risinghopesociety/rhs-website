import Link from "next/link";
import { DownloadIcon3D as Download } from "@/components/Icons3D";
import { LogoMark } from "./Logo";
import { UI, t, type Locale } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/content";

export function Footer({ lang, site, apkUrl }: { lang: Locale; site: SiteSettings; apkUrl: string }) {
  const base = `/${lang}`;
  const col = (title: string, items: { href: string; label: string }[]) => (
    <div>
      <h2 className="font-sans text-base font-semibold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={base + i.href} className="text-white/70 transition-colors hover:text-white">
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="mt-24 bg-gray-900 text-gray-300">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-white p-1.5">
              <LogoMark className="size-11" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-xl font-semibold text-white">{t(site.name, lang)}</p>
              <p className="text-sm text-white/60">{t(site.tagline, lang)}</p>
            </div>
          </div>
          <p className="mt-5 max-w-xs text-white/70">{t(site.footerBlurb, lang)}</p>
          <p className="mt-5 font-display text-brand-200">{t(site.motto, lang)}</p>
          {apkUrl && (
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href={apkUrl} download className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-sm font-medium text-white hover:border-white hover:text-white">
                <Download className="size-4" aria-hidden />
                {t(UI.common.installApp, lang)}
              </a>
              <Link href={`${base}/app`} className="text-sm text-white/70 underline-offset-4 hover:text-white hover:underline">{t(UI.common.howInstall, lang)}</Link>
            </div>
          )}
        </div>
        {col(t(UI.common.explore, lang), [
          { href: "", label: t(UI.nav.home, lang) },
          { href: "/members", label: t(UI.nav.members, lang) },
          { href: "/donate", label: t(UI.nav.donate, lang) },
          { href: "/help", label: t(UI.nav.help, lang) },
          { href: "/work", label: t(UI.nav.work, lang) },
        ])}
        {col(t(UI.common.community, lang), [
          { href: "/news", label: t(UI.nav.news, lang) },
          { href: "/stories", label: t(UI.nav.stories, lang) },
          { href: "/team", label: t(UI.nav.team, lang) },
        ])}
        <div>
          <h2 className="font-sans text-base font-semibold text-white">{t(UI.common.contactUs, lang)}</h2>
          <ul className="mt-4 space-y-2.5 text-white/70">
            {site.phone && <li dir="ltr" className="text-start"><a href={`tel:${site.phone.replace(/\s|-/g, "")}`} className="hover:text-white">{site.phone}</a></li>}
            {site.email && <li dir="ltr" className="break-all text-start"><a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a></li>}
            <li><Link href={`${base}/contact`} className="font-semibold text-brand-200 hover:underline">{t(UI.common.contactUs, lang)}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-white/55">
          <p>© {new Date().getFullYear()} {t(site.name, lang)}, {t(site.location, lang)}</p>
          <p className="flex gap-5">
            <Link href={`${base}/privacy`} className="hover:text-white">{t(UI.common.privacy, lang)}</Link>
            <Link href={`${base}/terms`} className="hover:text-white">{t(UI.common.terms, lang)}</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
