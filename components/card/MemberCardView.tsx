"use client";

import { useRef, useState } from "react";
import { Download, Maximize2, Printer, X } from "@/components/icons";
import { MemberCardSvg } from "./MemberCardSvg";
import { buildCardSheetPdf } from "@/lib/card-pdf";
import { bothSidesPng, saveBlob, svgToBlob } from "@/lib/card-export";
import { STATUS_STYLE } from "@/lib/card-layout";
import type { CardData } from "@/lib/card-types";

const T = {
  en: { title: "Digital membership card", front: "Front", back: "Back", pdf: "Download PDF / Print", png: "Download smart card", busy: "Preparing…", fail: "Could not create the file. Please try again.", zoom: "View larger", close: "Close", note: "Computer-generated digital membership card · CNIC size (85.6 × 54 mm)" },
  ur: { title: "ڈیجیٹل ممبرشپ کارڈ", front: "سامنے", back: "پیچھے", pdf: "PDF ڈاؤن لوڈ / پرنٹ", png: "اسمارٹ کارڈ ڈاؤن لوڈ کریں", busy: "تیار ہو رہا ہے…", fail: "فائل نہیں بن سکی۔ دوبارہ کوشش کریں۔", zoom: "بڑا کر کے دیکھیں", close: "بند کریں", note: "کمپیوٹر سے بنا ڈیجیٹل ممبرشپ کارڈ · شناختی کارڈ کے سائز کا (85.6 × 54 ملی میٹر)" },
} as const;

const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 text-base font-medium disabled:opacity-60";

/** Like the old site: a header with the status badge, the front and the back of the card, and the download buttons. `children` are the extra buttons (Search again, Back). */
export function MemberCardView({ lang = "en", card, regNo, children }: { lang?: "en" | "ur"; card: CardData; regNo: string; children?: React.ReactNode }) {
  const t = T[lang];
  const st = STATUS_STYLE[card.status] ?? STATUS_STYLE.Underprocess;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState<"front" | "back">("front");
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const svgOf = (r: React.RefObject<HTMLDivElement | null>) => r.current!.querySelector("svg") as SVGSVGElement;

  async function run(key: string, job: () => Promise<void>) {
    setBusy(key); setError(false);
    try { await job(); } catch { setError(true); } finally { setBusy(null); }
  }
  const open = (s: "front" | "back") => { setZoom(s); dialog.current?.showModal(); };

  const side = (s: "front" | "back", ref: React.RefObject<HTMLDivElement | null>) => (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t[s]}</p>
      <div className="overflow-hidden rounded-2xl shadow-sm ring-1 ring-line" dir="ltr">
        <div ref={ref} className="[&>svg]:h-auto [&>svg]:w-full"><MemberCardSvg data={card} side={s} /></div>
      </div>
      <button type="button" onClick={() => open(s)} className="mt-2 inline-flex items-center gap-1.5 rounded-full py-1 text-sm font-semibold text-green hover:underline"><Maximize2 className="size-4" aria-hidden />{t.zoom}</button>
    </div>
  );

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 card-flat" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-ink">{t.title}</h3>
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 py-1 text-sm font-bold tracking-wide" style={{ background: st.bg, borderColor: st.bd, color: st.tx }}>
          <i className="size-2.5 rounded-full" style={{ background: st.dot }} />{st.label}
        </span>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {side("front", front)}
        {side("back", back)}
      </div>

      <dialog ref={dialog} className="m-auto w-[min(94vw,60rem)] rounded-2xl bg-surface p-3 backdrop:bg-ink/70" dir="ltr" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <button type="button" onClick={() => dialog.current?.close()} className="mb-2 ms-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-ink hover:bg-wash"><X className="size-4" aria-hidden />{t.close}</button>
        <div className="overflow-hidden rounded-2xl ring-1 ring-line [&>svg]:h-auto [&>svg]:w-full"><MemberCardSvg data={card} side={zoom} /></div>
      </dialog>

      <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
        <button type="button" disabled={!!busy} className={`${btn} btn-press bg-green text-white hover:bg-green-deep`} onClick={() => run("sheet", async () => {
          const [f, b] = await Promise.all([svgToBlob(svgOf(front), "image/jpeg"), svgToBlob(svgOf(back), "image/jpeg")]);
          const pdf = await buildCardSheetPdf({ orgName: card.orgName, regNo, front: new Uint8Array(await f.arrayBuffer()), back: new Uint8Array(await b.arrayBuffer()) });
          saveBlob(new Blob([pdf as BlobPart], { type: "application/pdf" }), `RHS-card-${regNo}.pdf`);
        })}><Printer className="size-4" aria-hidden />{busy === "sheet" ? t.busy : t.pdf}</button>
        <button type="button" disabled={!!busy} className={`${btn} btn-press bg-green text-white hover:bg-green-deep`} onClick={() => run("png", async () => {
          saveBlob(await bothSidesPng(svgOf(front), svgOf(back)), `RHS-smart-card-${regNo}.png`);
        })}><Download className="size-4" aria-hidden />{busy === "png" ? t.busy : t.png}</button>
        {children}
      </div>
      {error && <p role="alert" className="mt-3 font-medium text-danger">{t.fail}</p>}
      <p className="mt-4 text-sm text-muted">{t.note}</p>
    </section>
  );
}
