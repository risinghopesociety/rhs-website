"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowRight, ServiceCard, ServiceLifebuoy, ServiceShield, ServiceTrack, type IconType } from "@/components/icons";
import { cn } from "@/lib/utils";

const ICONS: Record<string, IconType> = { card: ServiceCard, shield: ServiceShield, lifebuoy: ServiceLifebuoy, track: ServiceTrack };

export type HubOption = {
  id: string;
  /** URL hash that opens this option directly, e.g. "verify" for /members#verify (used by the QR code on the card). */
  hash: string;
  title: string;
  text: string;
  icon: keyof typeof ICONS;
  /** wide = two-column form (registration); otherwise a narrow single column. */
  wide?: boolean;
};

const BackCtx = createContext<() => void>(() => {});
/** Forms call this to get the "Back" action that returns to the two-option start screen. */
export const useHubBack = () => useContext(BackCtx);

/**
 * Shows two big options first. Choosing one shows ONLY that form (never both at once);
 * the form's Back button returns here.
 */
export function ModeHub({ options, panels }: { options: HubOption[]; panels: Record<string, React.ReactNode> }) {
  const [mode, setMode] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const open = useCallback((id: string | null) => {
    setMode(id);
    const o = options.find((x) => x.id === id);
    history.replaceState(null, "", o ? `#${o.hash}` : location.pathname + location.search);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, [options]);

  // Open the right form when the page is reached with a hash (/members#verify) or the hash changes.
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      setMode(options.find((o) => o.hash === h)?.id ?? null);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [options]);

  const current = options.find((o) => o.id === mode);

  return (
    <div ref={top} className="container-x scroll-mt-24 py-10 sm:py-14">
      {!current ? (
        <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-2">
          {options.map((o) => {
            const Icon = ICONS[o.icon];
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => open(o.id)}
                className="group card-flat flex flex-col items-start rounded-2xl border border-line bg-surface p-6 text-start sm:p-8"
              >
                <span className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105"><Icon className="size-20" aria-hidden /></span>
                <span className="mt-5 block font-display text-xl font-semibold text-ink">{o.title}</span>
                <span className="mt-1.5 block text-muted">{o.text}</span>
                <span className="mt-6 inline-flex size-10 items-center justify-center rounded-full bg-wash-strong text-ink transition-colors group-hover:bg-green group-hover:text-white">
                  <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <section aria-labelledby="hub-title" className={cn("mx-auto", current.wide ? "max-w-3xl" : "max-w-xl")}>
          <h2 id="hub-title" className="font-bold">{current.title}</h2>
          <p className="mb-8 mt-3 max-w-xl">{current.text}</p>
          <BackCtx.Provider value={() => open(null)}>{panels[current.id]}</BackCtx.Provider>
        </section>
      )}
    </div>
  );
}
