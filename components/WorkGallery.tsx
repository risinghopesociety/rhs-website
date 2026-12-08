"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, ShareIcon, X } from "./icons";

type Photo = { thumb: string; full: string };

/** Photo grid with a full-screen viewer (arrow keys and swipe). */
export function WorkGallery({ photos, title, close, prev, next }: { photos: Photo[]; title: string; close: string; prev: string; next: string }) {
  const [at, setAt] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const isOpen = at !== null;
  const step = (d: number) => setAt((i) => (i === null ? i : (i + d + photos.length) % photos.length));

  useEffect(() => {
    if (!isOpen) return;
    dialog.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const round = "flex size-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30";

  return (
    <>
      <div className="columns-2 gap-3 lg:columns-3">
        {photos.map((p, i) => (
          <button key={i} type="button" onClick={() => setAt(i)} aria-label={`${title} ${i + 1}`} className="group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-wash">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.thumb} alt="" loading="lazy" className="w-full transition-transform duration-500 group-hover:scale-[1.03]" />
            <span className="absolute end-2 bottom-2 hidden rounded-full bg-black/60 p-2 text-white group-hover:block"><Maximize2 className="size-3.5" /></span>
          </button>
        ))}
      </div>

      {at !== null && (
        <dialog
          ref={dialog}
          onClose={() => setAt(null)}
          aria-label={title}
          dir="ltr"
          onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
          className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0"
        >
          <div className="relative flex size-full items-center justify-center p-4" onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[at].full} alt={`${title} ${at + 1}`} className="max-h-[82dvh] max-w-full rounded-lg object-contain" />
            <button type="button" onClick={() => dialog.current?.close()} aria-label={close} className={`${round} absolute top-4 right-4`}><X className="size-5" /></button>
            {photos.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={prev} className={`${round} absolute bottom-4 left-4 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2`}><ChevronLeft className="size-5" /></button>
                <button type="button" onClick={() => step(1)} aria-label={next} className={`${round} absolute right-4 bottom-4 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2`}><ChevronRight className="size-5" /></button>
                <span className="absolute bottom-6 rounded-full bg-white/15 px-4 py-1 text-sm text-white">{at + 1} / {photos.length}</span>
              </>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}

export function ShareButton({ title, label, copied }: { title: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setDone(true); }
    } catch { /* the visitor closed the share sheet */ }
  }
  return (
    <button type="button" onClick={share} className="inline-flex h-12 items-center gap-2 rounded-lg border border-ink bg-white px-6 font-medium text-ink hover:bg-wash">
      <ShareIcon className="size-4" />{done ? copied : label}
    </button>
  );
}
