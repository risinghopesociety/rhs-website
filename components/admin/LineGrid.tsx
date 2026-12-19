"use client";

import { useState } from "react";

type Opt = { id: string; label: string };
type Line = { kind: "grant" | "head"; id: string; label: string; narration: string; amount: number };
const field = "h-12 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink";

/** The entry grid of a debit voucher: pick a case or an expense head, narration, amount, press Add. Several lines make one voucher. */
export function LineGrid({ cases, heads, initialKind = "grant" }: { cases: Opt[]; heads: Opt[]; initialKind?: "grant" | "head" }) {
  const [kind, setKind] = useState<"grant" | "head">(initialKind);
  const [item, setItem] = useState("");
  const [narr, setNarr] = useState("");
  const [amt, setAmt] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [err, setErr] = useState("");
  const list = kind === "grant" ? cases : heads;
  // What is typed in the boxes counts as a line by itself, so one payment needs no "Add" press: just Save.
  const draftAmt = Math.round(Number(amt.replace(/,/g, "")) * 100) / 100;
  const draftOpt = list.find((x) => x.id === item);
  const draft: Line | null = draftOpt && draftAmt > 0 ? { kind, id: item, label: draftOpt.label, narration: narr.trim().length >= 2 ? narr.trim() : draftOpt.label.split(" · ").slice(0, 2).join(" · "), amount: draftAmt } : null;
  const all = draft && lines.length < 30 ? [...lines, draft] : lines;
  const total = all.reduce((s, l) => s + l.amount, 0);

  function add() {
    if (!draftOpt) return setErr(kind === "grant" ? "Choose the case first." : "Choose the expense first.");
    if (!draft) return setErr("Write the amount first.");
    if (lines.length >= 30) return setErr("A voucher can have at most 30 lines.");
    setLines([...lines, draft]);
    setItem(""); setNarr(""); setAmt(""); setErr("");
  }
  const onEnter = (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); add(); } };

  const payload = JSON.stringify(all.map((l) => ({ grant: l.kind === "grant" ? l.id : null, head: l.kind === "head" ? l.id : null, narration: l.narration, amount: l.amount })));
  return (
    <div className="space-y-3">
      <input type="hidden" name="lines" value={payload} />
      <div className="rounded-xl border border-line bg-wash p-3 sm:p-4">
        <div role="tablist" aria-label="Line type" className="mb-3 grid grid-cols-2 gap-2 sm:max-w-sm">
          {([["grant", "Help a case"], ["head", "Office expense"]] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setItem(""); setErr(""); }}
              className={`min-h-11 rounded-full border px-3 text-sm font-semibold ${kind === k ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink"}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_9rem_auto] md:items-end">
          <label className="block text-sm font-medium text-ink">{kind === "grant" ? "Which case?" : "Which expense?"}
            <select value={item} onChange={(e) => setItem(e.target.value)} onKeyDown={onEnter} className={`${field} mt-1.5`}>
              <option value="">{kind === "grant" ? "Choose a case…" : "Choose an expense…"}</option>
              {list.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-ink">What is it for? <span className="font-normal text-muted">(not needed)</span>
            <input value={narr} onChange={(e) => setNarr(e.target.value)} onKeyDown={onEnter} maxLength={200} placeholder="Write if you want" className={`${field} mt-1.5`} />
          </label>
          <label className="block text-sm font-medium text-ink">Amount (Rs.)
            <input value={amt} onChange={(e) => setAmt(e.target.value)} onKeyDown={onEnter} inputMode="decimal" placeholder="0" className={`${field} mt-1.5`} />
          </label>
          <button type="button" onClick={add} className="h-12 rounded-full border border-ink bg-surface px-6 font-semibold text-ink">Add another</button>
        </div>
        {err && <p role="alert" className="mt-2 text-sm font-medium text-danger">{err}</p>}
      </div>

      <div className="overflow-hidden rounded-xl border border-line">
        {all.length === 0 ? <p className="px-4 py-6 text-center text-sm text-muted">Choose who the money is for and write the amount. Then press Save.</p> : (
          <ul className="divide-y divide-line">
            {all.map((l, i) => (
              <li key={i} className="flex items-start gap-3 px-3 py-3 sm:px-4">
                <span className="w-6 shrink-0 pt-0.5 text-sm text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block break-words font-medium text-ink">{l.label}</span><span className="block break-words text-sm text-muted">{l.narration}</span></span>
                <span className="shrink-0 text-end"><span className="block font-semibold text-ink">{l.amount.toLocaleString("en-PK")}</span>
                  {i < lines.length ? <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="min-h-9 text-sm font-medium text-danger underline">Remove</button> : <span className="block text-sm text-muted">ready</span>}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-line bg-wash px-4 py-3"><span className="text-sm font-medium text-muted">Total</span><span className="font-display text-xl font-semibold text-ink">Rs. {total.toLocaleString("en-PK")}</span></div>
      </div>
      <input type="hidden" name="total_check" value={String(total)} />
    </div>
  );
}
