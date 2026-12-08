"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarIcon, MapPin, PhotosIcon, PlayIcon, SearchIcon } from "./icons";

export type WorkCard = { id: string; href: string; title: string; text: string; location: string; year: string; cover: string; photos: number; videos: number };
export type WorkLabels = { projects: string; locations: string; photos: string; videos: string; search: string; all: string; view: string; more: string; none: string };

const PAGE = 12;

/** Totals, search, location filters, project cards and "Show more". */
export function WorkList({ works, labels }: { works: WorkCard[]; labels: WorkLabels }) {
  const [search, setSearch] = useState("");
  const [place, setPlace] = useState("");
  const [shown, setShown] = useState(PAGE);

  const places = [...new Set(works.map((w) => w.location).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const q = search.trim().toLowerCase();
  const list = works.filter((w) => (!place || w.location === place) && (!q || [w.title, w.text, w.location, w.year].some((v) => v.toLowerCase().includes(q))));
  const totals = [
    [works.length, labels.projects],
    [places.length, labels.locations],
    [works.reduce((n, w) => n + w.photos, 0), labels.photos],
    [works.reduce((n, w) => n + w.videos, 0), labels.videos],
  ] as const;

  const pick = (p: string) => { setPlace(p); setShown(PAGE); };
  const chip = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"}`;
  const pill = "absolute flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold";

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {totals.map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl border border-line px-4 py-3 text-center">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-bold text-ink">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="my-8 flex flex-wrap items-center justify-between gap-4">
        <label className="relative block w-full sm:max-w-sm">
          <SearchIcon className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} placeholder={labels.search} aria-label={labels.search}
            className="h-12 w-full rounded-full border border-line bg-white ps-11 pe-4 text-ink focus:border-ink focus:outline-none" />
        </label>
        {places.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!place} onClick={() => pick("")} className={chip(!place)}>{labels.all}</button>
            {places.map((p) => <button key={p} type="button" aria-pressed={place === p} onClick={() => pick(p)} className={chip(place === p)}>{p}</button>)}
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <p className="py-14 text-center text-muted">{labels.none}</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.slice(0, shown).map((w) => (
            <li key={w.id}>
              <article className="card-flat group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                <Link href={w.href} tabIndex={-1} aria-hidden className="relative block aspect-[16/10] overflow-hidden bg-wash">
                  {w.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.cover} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted-soft"><PhotosIcon className="size-10" /></span>
                  )}
                  {w.videos > 0 && <span className="absolute start-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white rtl:translate-x-1/2"><PlayIcon className="size-5" /></span>}
                  {w.year && <span className={`${pill} start-3 top-3 bg-white text-ink`}><CalendarIcon className="size-3.5" />{w.year}</span>}
                  {w.photos > 1 && <span className={`${pill} end-3 bottom-3 bg-black/70 text-white`}><PhotosIcon className="size-3.5" />{w.photos}</span>}
                </Link>
                <div className="flex flex-1 flex-col items-start p-5">
                  {w.location && <span className="mb-3 flex items-center gap-1.5 rounded-full bg-wash-strong px-3 py-1 text-xs font-medium text-ink"><MapPin className="size-3.5" />{w.location}</span>}
                  <h2 className="!text-lg !font-semibold">{w.title}</h2>
                  {w.text && <p className="mt-2 line-clamp-3 text-[0.95rem] break-words text-muted">{w.text}</p>}
                  <div className="mt-auto w-full pt-5">
                    <Link href={w.href} className="btn-press flex min-h-12 w-full items-center justify-center rounded-lg bg-green px-4 font-medium text-white hover:bg-green-deep">{labels.view}</Link>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {list.length > shown && (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setShown(shown + PAGE)} className="h-12 rounded-lg border border-ink bg-white px-8 font-medium text-ink hover:bg-wash">{labels.more}</button>
        </div>
      )}
    </>
  );
}
