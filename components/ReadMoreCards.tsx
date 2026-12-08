"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarIcon, MapPin, PhotosIcon, X } from "./icons";

export type ReadCard = { id: string; title: string; text: string; tag: string; meta: string; image: string; large: string };
type Props = { items: ReadCard[]; variant: "news" | "story"; readMore: string; close: string };

/** Card grid: three lines of text, "Read more" only when the text is cut off, and the full item in a pop-up. */
export function ReadMoreCards({ items, variant, readMore, close }: Props) {
  const [open, setOpen] = useState<ReadCard | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const Meta = variant === "news" ? CalendarIcon : MapPin;

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const badge = "rounded-full bg-green-wash px-3 py-1 text-xs font-semibold text-green-deep";

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <article className="card-flat relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
              {variant === "story" && <span className={`absolute start-3 top-3 ${badge}`}>{item.tag}</span>}
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt="" loading="lazy" className={`w-full object-cover ${variant === "news" ? "h-48" : "h-56"}`} />
              ) : (
                <div className={`flex items-center justify-center bg-wash text-muted-soft ${variant === "news" ? "h-48" : "h-56"}`}><PhotosIcon className="size-10" /></div>
              )}
              <div className="flex flex-1 flex-col items-start p-5">
                {variant === "news" && <span className={`mb-3 ${badge}`}>{item.tag}</span>}
                {variant === "news" && <p className="flex items-center gap-2 text-sm text-muted"><Meta className="size-4" />{item.meta}</p>}
                <h2 className="mt-1 !text-lg !font-semibold">{item.title}</h2>
                {variant === "story" && <p className="mt-1 flex items-center gap-2 text-sm text-muted"><Meta className="size-4" />{item.meta}</p>}
                <Clamped text={item.text} label={readMore} onMore={() => setOpen(item)} />
              </div>
            </article>
          </li>
        ))}
      </ul>

      {open && (
        <dialog
          ref={dialog}
          onClose={() => setOpen(null)}
          onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
          aria-label={open.title}
          className="m-auto max-h-[90dvh] w-[min(100%-2rem,40rem)] overflow-y-auto rounded-2xl bg-surface p-0 text-ink-soft shadow-xl backdrop:bg-ink/60"
        >
          <div className="sticky top-0 z-10 flex h-0 justify-end">
            <button type="button" onClick={() => dialog.current?.close()} aria-label={close} className="m-3 flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink shadow-sm">
              <X className="size-4" />
            </button>
          </div>
          {open.large && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={open.large} alt="" className="max-h-80 w-full object-cover" />
          )}
          <div className={`p-6 ${open.large ? "" : "pt-16"}`}>
            <span className={badge}>{open.tag}</span>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Meta className="size-4" />{open.meta}</p>
            <h2 className="mt-2">{open.title}</h2>
            <p className="mt-4 whitespace-pre-line break-words">{open.text}</p>
          </div>
        </dialog>
      )}
    </>
  );
}

function Clamped({ text, label, onMore }: { text: string; label: string; onMore: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setCut(el.scrollHeight > el.clientHeight + 1);
    const watch = new ResizeObserver(check);
    watch.observe(el);
    return () => watch.disconnect();
  }, [text]);
  return (
    <>
      <p ref={ref} className="mt-3 line-clamp-3 text-[0.95rem] break-words text-muted">{text}</p>
      {cut && <button type="button" onClick={onMore} className="mt-3 min-h-11 font-semibold text-green hover:text-green-deep">{label}</button>}
    </>
  );
}
