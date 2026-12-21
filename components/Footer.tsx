import Link from "next/link";
import { Download } from "@/components/icons";
import { LogoMark } from "./Logo";
import { UI, t, type Locale } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/content";

export function Footer({ lang, site, apkUrl }: { lang: Locale; site: SiteSettings; apkUrl: string }) {
  const base = `/${lang}`;
  const col = (title: string, items: { href: string; label: string }[]) => (
    <div>
      <h2 className="font-sans text-base font-semibold text-ink">{title}</h2>
      <ul className="mt-3 space-y-1">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={base + i.href} className="inline-block py-1.5 text-sm text-ink hover:underline">
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="mt-24 border-t border-line bg-wash text-ink-soft">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span>
              <LogoMark className="size-11" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold text-ink">{t(site.name, lang)}</p>
              <p className="text-sm text-muted">{t(site.tagline, lang)}</p>
            </div>
          </div>
          <p className="mt-5 max-w-xs text-sm text-ink-soft">{t(site.footerBlurb, lang)}</p>
          <p className="mt-5 font-display text-sm font-semibold text-green">{t(site.motto, lang)}</p>
          {apkUrl && (
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href={apkUrl} download className="inline-flex items-center gap-2 rounded-lg border border-ink bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-wash">
                <Download className="size-4" aria-hidden />
                {t(UI.common.installApp, lang)}
              </a>
              <Link href={`${base}/app`} className="text-sm text-ink underline-offset-4 hover:underline">{t(UI.common.howInstall, lang)}</Link>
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
          <h2 className="font-sans text-base font-semibold text-ink">{t(UI.common.contactUs, lang)}</h2>
          <ul className="mt-4 space-y-3 text-sm text-ink">
            {site.phone && <li dir="ltr" className="text-start"><a href={`tel:${site.phone.replace(/\s|-/g, "")}`} className="inline-block py-1.5 hover:underline">{site.phone}</a></li>}
            {site.email && <li dir="ltr" className="break-all text-start"><a href={`mailto:${site.email}`} className="inline-block py-1.5 hover:underline">{site.email}</a></li>}
            <li><Link href={`${base}/contact`} className="inline-block py-1.5 font-semibold text-ink underline">{t(UI.common.contactUs, lang)}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted">
          <p>© {new Date().getFullYear()} {t(site.name, lang)}, {t(site.location, lang)}</p>
          <p className="flex gap-3">
            <Link href={`${base}/privacy`} className="inline-block py-2 hover:underline">{t(UI.common.privacy, lang)}</Link>
            <Link href={`${base}/terms`} className="inline-block px-1 py-2 hover:underline">{t(UI.common.terms, lang)}</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
