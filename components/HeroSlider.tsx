"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeftIcon3D as ChevronLeft, ChevronRightIcon3D as ChevronRight, PauseIcon3D as Pause, PlayIcon3D as Play } from "@/components/Icons3D";
import { cn } from "@/lib/utils";

export type SlideView = { image: string; title: string; caption: string };
type Labels = { prev: string; next: string; pause: string; play: string; heading: string };

const INTERVAL = 6000;

export function HeroSlider({ slides, labels }: { slides: SlideView[]; labels: Labels }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = slides.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    if (!playing || hover || reduced || n < 2) return;
    const id = window.setTimeout(() => go(1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [i, playing, hover, reduced, n, go]);

  if (n === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.heading}
      className="relative"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] bg-wash shadow-2xl shadow-ink/20 ring-1 ring-ink/10">
        {slides.map((s, idx) => (
          <figure
            key={s.image + idx}
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} / ${n}`}
            aria-hidden={idx !== i}
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              idx === i ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <Image
              src={s.image}
              alt={s.title}
              fill
              priority={idx === 0}
              sizes="(min-width: 1024px) 34rem, 92vw"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 via-ink/55 to-transparent px-6 pb-20 pt-24 text-white">
              <figcaption>
                <p className="font-display text-2xl font-semibold leading-snug">{s.title}</p>
                <p className="mt-2 max-w-sm text-[0.98rem] text-white/85">{s.caption}</p>
              </figcaption>
            </div>
          </figure>
        ))}

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-5 pb-5">
          <div className="flex items-center gap-2" role="tablist" aria-label={labels.heading}>
            {slides.map((s, idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={idx === i}
                aria-label={s.title}
                onClick={() => setI(idx)}
                className="group flex h-6 items-center"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-all duration-300",
                    idx === i ? "w-9 bg-gold" : "w-4 bg-white/55 group-hover:bg-white",
                  )}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? labels.pause : labels.play}
              className="inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
            >
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={labels.prev}
              className="inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
            >
              <ChevronLeft className="size-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={labels.next}
              className="inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
            >
              <ChevronRight className="size-5 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
