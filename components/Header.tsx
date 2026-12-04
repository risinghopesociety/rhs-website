"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDownIcon3D as ChevronDown, MenuIcon3D as Menu, CloseIcon3D as X } from "@/components/Icons3D";
import { LogoMark } from "./Logo";
import { cn } from "@/lib/utils";
import { UI, t, type Locale } from "@/lib/i18n";

type Props = { lang: Locale; name: string; tagline: string };

const main = [
  { key: "home", href: "" },
  { key: "members", href: "/members" },
  { key: "help", href: "/help" },
  { key: "work", href: "/work" },
] as const;
const more = [
  { key: "news", href: "/news" },
  { key: "stories", href: "/stories" },
  { key: "team", href: "/team" },
  { key: "contact", href: "/contact" },
] as const;

export function Header({ lang, name, tagline }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  const base = `/${lang}`;
  const isActive = (href: string) => (href === "" ? pathname === base : pathname.startsWith(base + href));
  const otherLang: Locale = lang === "en" ? "ur" : "en";
  const switchHref = pathname.replace(/^\/(en|ur)/, `/${otherLang}`) || `/${otherLang}`;

  const link = (active: boolean) =>
    cn(
      "rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
      active ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-brand-50 hover:text-brand-700",
    );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-brand-100 bg-white shadow-sm transition-shadow",
        scrolled ? "shadow-md" : "",
      )}
    >
      <div className="container-x flex h-[4.5rem] items-center gap-4">
        <Link href={base} className="flex items-center gap-3" aria-label={name}>
          <LogoMark className="size-11" />
          <span className="leading-tight">
            <span className="block whitespace-nowrap font-display text-lg font-bold tracking-tight text-ink md:text-2xl">{name}</span>
            <span className="hidden text-[0.78rem] text-muted sm:block">{tagline}</span>
          </span>
        </Link>

        <nav className="ms-auto hidden items-center gap-1 lg:flex" aria-label="Main">
          {main.map((i) => (
            <Link key={i.key} href={base + i.href} className={link(isActive(i.href))} aria-current={isActive(i.href) ? "page" : undefined}>
              {t(UI.nav[i.key], lang)}
            </Link>
          ))}
          <div
            className="relative"
            onMouseLeave={() => setMoreOpen(false)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setMoreOpen(false);
            }}
          >
            <button
              type="button"
              className={cn(link(more.some((m) => isActive(m.href))), "inline-flex items-center gap-1")}
              aria-expanded={moreOpen}
              aria-haspopup="true"
              onClick={() => setMoreOpen((v) => !v)}
              onMouseEnter={() => setMoreOpen(true)}
            >
              {t(UI.nav.more, lang)}
              <ChevronDown className="size-4" aria-hidden />
            </button>
            {moreOpen && (
              <div className="absolute end-0 top-full w-48 pt-2">
                <div className="rounded-xl border border-brand-100 bg-white p-2 shadow-lg">
                  {more.map((i) => (
                    <Link key={i.key} href={base + i.href} className="block rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-brand-50 hover:text-brand-700">
                      {t(UI.nav[i.key], lang)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        <div className="ms-auto flex items-center gap-2 lg:ms-3">
          <Link
            href={switchHref}
            hrefLang={otherLang}
            className="rounded-lg border border-brand-100 bg-white px-4 py-1.5 text-base font-semibold leading-normal text-brand-700 hover:bg-brand-50"
            onClick={() => {
              document.cookie = `rhs_lang=${otherLang}; path=/; max-age=31536000; samesite=lax`;
            }}
          >
            {t(UI.common.switchTo, lang)}
          </Link>
          <Link
            href={`${base}/donate`}
            className="hidden gloss rounded-xl bg-green px-5 py-2.5 text-[0.95rem] font-semibold text-white hover:bg-green-deep sm:inline-flex"
          >
            {t(UI.nav.donate, lang)}
          </Link>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-lg text-brand-700 hover:bg-brand-50 lg:hidden"
            aria-label={t(open ? UI.common.close : UI.common.menu, lang)}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-brand-100 bg-white lg:hidden" aria-label="Mobile">
          <div className="container-x grid gap-1 py-4">
            {[...main, ...more].map((i) => (
              <Link key={i.key} href={base + i.href} className={cn(link(isActive(i.href)), "text-base")}>
                {t(UI.nav[i.key], lang)}
              </Link>
            ))}
            <Link href={`${base}/donate`} className="mt-2 gloss rounded-xl bg-green px-5 py-3 text-center font-semibold text-white">
              {t(UI.nav.donate, lang)}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
