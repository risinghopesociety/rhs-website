import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getAppVersion, getSite } from "@/lib/cms";
import { LOCALES, UI, dirOf, isLocale, t } from "@/lib/i18n";

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const site = await getSite();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rhs-pk.vercel.app";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${t(site.name, lang)} — ${t(site.location, lang)}`, template: `%s — ${t(site.name, lang)}` },
    description: t(site.footerBlurb, lang),
    alternates: { languages: { en: "/en", ur: "/ur" } },
    openGraph: { siteName: t(site.name, lang), type: "website", locale: lang === "ur" ? "ur_PK" : "en_PK" },
  };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [site, app] = await Promise.all([getSite(), getAppVersion()]);
  const apkUrl = app?.apk_url || site.androidApkUrl;

  return (
    <html lang={lang} dir={dirOf(lang)}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-2.5 focus:text-white"
        >
          {t(UI.common.skip, lang)}
        </a>
        <Header lang={lang} name={t(site.name, lang)} tagline={t(site.tagline, lang)} />
        <main id="main">{children}</main>
        <Footer lang={lang} site={site} apkUrl={apkUrl} />
        <WhatsAppFloat lang={lang} number={site.whatsapp} />
      </body>
    </html>
  );
}
