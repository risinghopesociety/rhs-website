"use client";

import { useState } from "react";
import { FileText } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import { saveBlob } from "@/lib/card-export";
import type { LedgerInput } from "@/lib/card-types";
import { buildLedgerPdf, maskCnic } from "@/lib/ledger";
import { amountInWords } from "@/lib/words";

export type StatementInfo = {
  name: string; regNo: string; cnic: string; membership: string; status: string; validUpto: string;
  org: NonNullable<LedgerInput["org"]>;
  donations: LedgerInput["donations"];
  signature: string | null; stamp: string | null; photo: string | null;
};

const T = {
  en: { pdf: "Download PDF", busy: "Preparing…", fail: "Could not create the file. Please try again." },
  ur: { pdf: "PDF ڈاؤن لوڈ کریں", busy: "تیار ہو رہا ہے…", fail: "فائل نہیں بن سکی۔ دوبارہ کوشش کریں۔" },
} as const;

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });
const dateKey = (s: string) => { const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(s.trim()); return m ? Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]) : 0; };
const num = (n: number) => Math.round(n).toLocaleString("en-US");

/** Builds and saves the A4 statement. Shared by the public page and the admin member page. */
export async function downloadStatementPdf(i: StatementInfo, status: string) {
  const pdf = await buildLedgerPdf({
    org: { name: i.org.name, tagline: i.org.tagline, phone: i.org.phone, email: i.org.email },
    member: { name: i.name, regNo: i.regNo, cnic: i.cnic, membership: i.membership, status, validUpto: i.validUpto },
    donations: i.donations,
    generatedOn: today(),
    signature: i.signature,
    stamp: i.stamp,
  });
  saveBlob(new Blob([pdf as BlobPart], { type: "application/pdf" }), `RHS-ledger-${i.regNo}.pdf`);
}

/** The on-screen charity statement, in the same order as the old site: letterhead, member, totals, table, amount in words, signature and stamp. */
export function LedgerStatement({ lang = "en", info, status, children }: { lang?: "en" | "ur"; info: StatementInfo; status: string; children?: React.ReactNode }) {
  const t = T[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  // oldest first, so the running total reads like a bank statement
  const rows = info.donations.map((d, idx) => ({ ...d, idx })).sort((a, b) => dateKey(a.date) - dateKey(b.date) || b.idx - a.idx);
  let run = 0;
  const lines = rows.map((d) => ({ ...d, running: (run += d.amount) }));
  const total = run;
  const last = lines[lines.length - 1];
  const period = lines.length ? `Period: ${lines[0].date} to ${last.date}` : "No donations recorded";
  const dot = { Active: "#008a05", Expired: "#6a6a6a", Banned: "#c13515" }[status] ?? "#ff385c";
  const k = "text-[0.7rem] font-semibold uppercase tracking-wider text-muted";

  return (
    <section className="space-y-5" aria-live="polite">
      {/* The statement is an English document, like the PDF, so it always reads left to right. */}
      <div dir="ltr" className="overflow-hidden rounded-2xl border border-line bg-white text-left card-flat">
        <div className="h-1 bg-green" />
        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <LogoMark className="size-12" />
            <div className="min-w-0 flex-1 basis-40">
              <h3 className="text-lg font-bold text-ink">{info.org.name}</h3>
              <p className="text-sm text-muted">{info.org.address}</p>
            </div>
            <div className="w-full text-xs font-bold uppercase tracking-wider text-green sm:w-auto sm:text-right">Charity donation ledger<span className="block font-normal normal-case tracking-normal text-muted">{today()}</span></div>
          </div>
          <hr className="border-line" />
          <div><h4 className="text-xl font-bold text-ink">Charity Donation Statement</h4><p className="text-sm text-muted">{period}</p></div>

          <div className="flex gap-4 rounded-xl border border-line p-4">
            {info.photo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={info.photo} alt="" className="h-28 w-24 shrink-0 rounded-lg object-cover" />
              : <div className="h-28 w-24 shrink-0 rounded-lg bg-wash" />}
            <dl className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {([["Member name", info.name], ["Registration no.", info.regNo], ["Membership type", info.membership], ["CNIC", maskCnic(info.cnic)], ["Valid upto", info.validUpto || "—"]] as const).map(([l, v]) => (
                <div key={l} className="min-w-0"><dt className={k}>{l}</dt><dd className="break-words font-semibold text-ink">{v}</dd></div>
              ))}
              <div><dt className={k}>Status</dt><dd className="inline-flex items-center gap-2 font-semibold text-ink"><i className="size-2.5 rounded-full" style={{ background: dot }} />{status.toUpperCase()}</dd></div>
            </dl>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-wash p-4 sm:col-span-1"><p className={k}>Total charity donated</p><p className="mt-1 text-2xl font-bold text-green">Rs. {num(total)}</p></div>
            <div className="rounded-xl bg-wash p-4"><p className={k}>Donations</p><p className="mt-1 text-xl font-bold text-ink">{lines.length}</p><p className="text-sm text-muted">recorded</p></div>
            <div className="rounded-xl bg-wash p-4"><p className={k}>Last donation</p><p className="mt-1 text-xl font-bold text-ink">{last?.date ?? "—"}</p><p className="text-sm text-muted">{last ? `Rs. ${num(last.amount)}` : ""}</p></div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="bg-wash text-xs uppercase tracking-wider text-muted">
                <tr><th className="p-3 text-left">#</th><th className="p-3 text-left">Date</th><th className="p-3 text-left">Method</th><th className="p-3 text-right">Amount</th><th className="p-3 text-right">Running total</th><th className="p-3 text-left">Membership validity</th></tr>
              </thead>
              <tbody>
                {lines.length === 0 && <tr><td colSpan={6} className="p-5 text-center italic text-muted">No charity records found.</td></tr>}
                {lines.map((d, i) => (
                  <tr key={d.idx} className="border-t border-line">
                    <td className="p-3 text-muted">{i + 1}</td>
                    <td className="whitespace-nowrap p-3">{d.date}</td>
                    <td className="p-3">{d.method || "Cash"}</td>
                    <td className="p-3 text-right font-bold text-ok-deep">{num(d.amount)}</td>
                    <td className="p-3 text-right">{num(d.running)}</td>
                    <td className="p-3 text-muted">{d.daysAdded ? `+${d.daysAdded} days · till ${d.validUpto || "—"}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-green-wash px-4 py-3 font-bold text-ink">
            <span>Total charity donated ({lines.length} {lines.length === 1 ? "donation" : "donations"})</span><span className="shrink-0 text-lg text-green">Rs. {num(total)}</span>
          </div>
          <p className="text-sm"><b className={k}>Amount in words</b><br />Rupees {amountInWords(total)} only.</p>
          <p className="text-sm text-muted">Computer-generated statement of the charity donations recorded by {info.org.name}. Download the PDF for the official copy with signature and stamp.</p>

          {/* signature and stamp, like on the printed copy */}
          <div className="flex justify-end pt-2">
            <div className="relative w-56 text-center">
              <div className="flex h-16 items-end justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {info.signature && <img src={info.signature} alt="Signature" className="max-h-14 max-w-[10rem] object-contain" />}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {info.stamp && <img src={info.stamp} alt="Official stamp" className="pointer-events-none absolute -left-8 -top-5 size-24 -rotate-12 opacity-90" />}
              <div className="mt-1 border-t border-ink/40 pt-1 text-[0.7rem] font-bold uppercase tracking-wider text-muted">Authorized signatory</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:flex sm:flex-wrap">
        <button type="button" disabled={busy} className="btn-press inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-green px-5 text-base font-medium text-white hover:bg-green-deep disabled:opacity-60"
          onClick={async () => { setBusy(true); setError(false); try { await downloadStatementPdf(info, status); } catch { setError(true); } finally { setBusy(false); } }}>
          <FileText className="size-4" aria-hidden />{busy ? t.busy : t.pdf}
        </button>
        {children}
      </div>
      {error && <p role="alert" className="font-medium text-danger">{t.fail}</p>}
    </section>
  );
}
