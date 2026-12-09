"use client";

import { useRef, useState } from "react";
import { Maximize2, X } from "@/components/icons";
import { Download, FileText, Printer } from "@/components/icons";
import { MemberCardSvg } from "./MemberCardSvg";
import { buildCardSheetPdf } from "@/lib/card-pdf";
import type { CardData, LedgerInput } from "@/lib/card-types";
import { saveBlob, svgToBlob } from "@/lib/card-export";
import { buildLedgerPdf } from "@/lib/ledger";

const T = {
  en: { front: "Front", back: "Back", png: "Download image", sheet: "Print sheet (PDF)", ledger: "Donation ledger (PDF)", busy: "Preparing…", fail: "Could not create the file. Please try again.", card: "Membership card", zoom: "View larger", close: "Close" },
  ur: { front: "سامنے", back: "پیچھے", png: "تصویر ڈاؤن لوڈ کریں", sheet: "پرنٹ شیٹ (PDF)", ledger: "عطیات کا کھاتہ (PDF)", busy: "تیار ہو رہا ہے…", fail: "فائل نہیں بن سکی۔ دوبارہ کوشش کریں۔", card: "ممبرشپ کارڈ", zoom: "بڑا کر کے دیکھیں", close: "بند کریں" },
} as const;

type Props = { lang?: "en" | "ur"; card: CardData | null; ledger: LedgerInput; memberName: string; regNo: string; membership: string; status: string; validUpto: string };

export function CardActions({ lang = "en", card, ledger, memberName, regNo, membership, status, validUpto }: Props) {
  const t = T[lang];
  const [side, setSide] = useState<"front" | "back">("front");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const svgOf = (r: React.RefObject<HTMLDivElement | null>) => r.current!.querySelector("svg") as SVGSVGElement;

  async function run(key: string, job: () => Promise<void>) {
    setBusy(key); setError(false);
    try { await job(); } catch { setError(true); } finally { setBusy(null); }
  }

  const stamp = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });
  const btn = "inline-flex items-center gap-2 rounded-full border border-ink/25 bg-surface px-5 py-2.5 text-[0.95rem] font-semibold text-ink hover:border-ink disabled:opacity-60";

  return (
    <div className="space-y-5">
      {card && (
        <div>
          <h3 className="text-xl font-semibold">{t.card}</h3>
          <div className="mt-3 inline-flex rounded-full bg-wash p-1" role="tablist">
            {(["front", "back"] as const).map((s) => (
              <button key={s} type="button" role="tab" aria-selected={side === s} onClick={() => setSide(s)}
                className={`rounded-full px-5 py-1.5 text-sm font-semibold ${side === s ? "bg-ink text-white" : "text-ink"}`}>{t[s]}</button>
            ))}
          </div>
          {/* The card is drawn at 1011x638 and scales down to fit; both sides stay in the page so they can be exported. */}
          <button type="button" onClick={() => dialog.current?.showModal()} className="ms-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-green hover:underline"><Maximize2 className="size-4" aria-hidden />{t.zoom}</button>
          <div className="mt-4 overflow-hidden rounded-2xl shadow-sm ring-1 ring-line" dir="ltr">
            <div ref={front} className={side === "front" ? "[&>svg]:h-auto [&>svg]:w-full" : "hidden"}><MemberCardSvg data={card} side="front" /></div>
            <div ref={back} className={side === "back" ? "[&>svg]:h-auto [&>svg]:w-full" : "hidden"}><MemberCardSvg data={card} side="back" /></div>
          </div>
        </div>
      )}

      {card && (
        <dialog ref={dialog} className="m-auto w-[min(94vw,60rem)] rounded-2xl bg-surface p-3 backdrop:bg-ink/70" dir="ltr" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
          <button type="button" onClick={() => dialog.current?.close()} className="mb-2 ms-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-ink hover:bg-wash"><X className="size-4" aria-hidden />{t.close}</button>
          <div className="overflow-hidden rounded-2xl ring-1 ring-line [&>svg]:h-auto [&>svg]:w-full"><MemberCardSvg data={card} side={side} /></div>
        </dialog>
      )}

      <div className="flex flex-wrap gap-3">
        {card && (
          <>
            <button type="button" className={btn} disabled={!!busy} onClick={() => run("png", async () => {
              saveBlob(await svgToBlob(svgOf(side === "front" ? front : back), "image/png"), `RHS-card-${regNo}-${side}.png`);
            })}><Download className="size-4" aria-hidden />{busy === "png" ? t.busy : `${t.png} (${t[side]})`}</button>
            <button type="button" className={btn} disabled={!!busy} onClick={() => run("sheet", async () => {
              const [f, b] = await Promise.all([svgToBlob(svgOf(front), "image/jpeg"), svgToBlob(svgOf(back), "image/jpeg")]);
              const pdf = await buildCardSheetPdf({ orgName: card.orgName, regNo, front: new Uint8Array(await f.arrayBuffer()), back: new Uint8Array(await b.arrayBuffer()) });
              saveBlob(new Blob([pdf as BlobPart], { type: "application/pdf" }), `RHS-card-${regNo}.pdf`);
            })}><Printer className="size-4" aria-hidden />{busy === "sheet" ? t.busy : t.sheet}</button>
          </>
        )}
        <button type="button" className={btn} disabled={!!busy} onClick={() => run("ledger", async () => {
          const pdf = await buildLedgerPdf({
            org: { name: card?.orgName ?? "Rising Hope Society", tagline: card?.orgTagline ?? "", phone: card?.orgPhone ?? "", email: card?.orgEmail ?? "" },
            member: { name: memberName, regNo, cnic: ledger.cnic, membership, status, validUpto },
            donations: ledger.donations,
            generatedOn: stamp,
            signature: ledger.signature ?? card?.signature,
            stamp: ledger.stamp ?? card?.stamp,
          });
          saveBlob(new Blob([pdf as BlobPart], { type: "application/pdf" }), `RHS-ledger-${regNo}.pdf`);
        })}><FileText className="size-4" aria-hidden />{busy === "ledger" ? t.busy : t.ledger}</button>
      </div>
      {error && <p role="alert" className="font-medium text-danger">{t.fail}</p>}
    </div>
  );
}
