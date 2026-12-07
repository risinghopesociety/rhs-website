"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "@/components/icons";
import { optimize } from "@/lib/media";
import { btn2Cls, inputCls } from "./ui";
import { uploadToCloudinary } from "./upload-client";

type Item = { type: "image" | "video"; url: string };

async function uploadFile(file: File): Promise<Item> {
  const r = await uploadToCloudinary(file);
  if (r.kind === "apk") throw new Error("Please choose a photo or a video.");
  return { type: r.kind, url: r.url };
}

/** One picture. Submits its link in a hidden input named `name`. */
export function ImageField({ name, defaultValue = "", label }: { name: string; defaultValue?: string; label: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);

  return (
    <div>
      <input type="hidden" name={name} value={url} />
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <div className="size-24 shrink-0 overflow-hidden rounded-lg bg-wash ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={optimize(url, { w: 200 })} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-xs text-muted">No photo</span>}
        </div>
        <div className="space-y-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={label} id={`${name}-file`}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true); setErr("");
              try {
                const r = await uploadFile(f);
                if (r.type !== "image") throw new Error("Please choose a photo.");
                setUrl(r.url);
              } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); }
              finally { setBusy(false); if (input.current) input.current.value = ""; }
            }} />
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`${name}-file`} className={btn2Cls + " cursor-pointer"}>{busy ? "Uploading…" : url ? "Change photo" : "Choose photo"}</label>
            {url && !busy && <button type="button" className={btn2Cls} onClick={() => setUrl("")}>Remove</button>}
          </div>
          {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
        </div>
      </div>
      <div className="mt-3">
        <label htmlFor={`${name}-link`} className="text-sm text-muted">Or paste a link (https://…)</label>
        <input id={`${name}-link`} type="url" inputMode="url" dir="ltr" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value.trim())} className={inputCls} />
      </div>
    </div>
  );
}

/** A list of photos and videos. Submits JSON in a hidden input named `name`. */
export function MediaListField({ name, defaultValue = [] }: { name: string; defaultValue?: Item[] }) {
  const [items, setItems] = useState<Item[]>(defaultValue);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const move = (i: number, by: -1 | 1) => setItems((cur) => {
    const j = i + by;
    if (j < 0 || j >= cur.length) return cur;
    const next = cur.slice();
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <ul className="mt-2 grid grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-6">
        {items.map((m, i) => (
          <li key={m.url + i} className="relative aspect-square overflow-hidden rounded-lg bg-ink ring-1 ring-line">
            {m.type === "video" ? <video src={optimize(m.url)} muted preload="metadata" className="size-full object-cover" /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={optimize(m.url, { w: 240 })} alt="" className="size-full object-cover" />}
            <button type="button" aria-label="Remove" onClick={() => setItems(items.filter((_, j) => j !== i))}
              className="absolute end-1 top-1 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink hover:bg-white"><X className="size-4" /></button>
            <span className="absolute inset-x-1 bottom-1 flex justify-between">
              <button type="button" aria-label={`Move item ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)}
                className="inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink hover:bg-white disabled:opacity-30"><ChevronLeft className="size-4 rtl:rotate-180" aria-hidden /></button>
              <button type="button" aria-label={`Move item ${i + 1} later`} disabled={i === items.length - 1} onClick={() => move(i, 1)}
                className="inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-ink hover:bg-white disabled:opacity-30"><ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></button>
            </span>
            {m.type === "video" && <span className="absolute start-1 top-1 rounded bg-white/90 px-1.5 text-xs font-semibold text-ink">Video</span>}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input id={`${name}-files`} type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="sr-only"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            setErr("");
            for (const f of files) {
              setBusy((n) => n + 1);
              try { const r = await uploadFile(f); setItems((cur) => [...cur, r]); }
              catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); }
              finally { setBusy((n) => n - 1); }
            }
          }} />
        <label htmlFor={`${name}-files`} className={btn2Cls + " cursor-pointer"}>{busy ? `Uploading ${busy}…` : "Add photos or videos"}</label>
        {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
      </div>
    </div>
  );
}
