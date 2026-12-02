"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { btn2Cls } from "./ui";

type Item = { type: "image" | "video"; url: string };

/** Makes a big phone photo smaller in the browser (max 1600px, JPEG) before it is uploaded. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
}

async function uploadFile(file: File): Promise<Item> {
  const blob = file.type.startsWith("image/") ? await shrink(file) : file;
  const type = blob.type || file.type;
  const ask = await fetch("/admin/api/upload", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, size: blob.size }) });
  const info = (await ask.json().catch(() => ({}))) as { uploadUrl?: string; publicUrl?: string; kind?: "image" | "video"; error?: string };
  if (!ask.ok || !info.uploadUrl || !info.publicUrl) throw new Error(info.error ?? "Upload was refused.");
  const put = await fetch(info.uploadUrl, { method: "PUT", headers: { "content-type": type }, body: blob });
  if (!put.ok) throw new Error("The file could not be stored. Check the R2 bucket's CORS setting.");
  return { type: info.kind ?? "image", url: info.publicUrl };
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
        <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-wash ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={url} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-xs text-muted">No photo</span>}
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
    </div>
  );
}

/** A list of photos and videos. Submits JSON in a hidden input named `name`. */
export function MediaListField({ name, defaultValue = [] }: { name: string; defaultValue?: Item[] }) {
  const [items, setItems] = useState<Item[]>(defaultValue);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <ul className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {items.map((m, i) => (
          <li key={m.url + i} className="relative aspect-square overflow-hidden rounded-xl bg-ink ring-1 ring-line">
            {m.type === "video" ? <video src={m.url} muted className="size-full object-cover" /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={m.url} alt="" className="size-full object-cover" />}
            <button type="button" aria-label="Remove" onClick={() => setItems(items.filter((_, j) => j !== i))}
              className="absolute end-1 top-1 inline-flex size-7 items-center justify-center rounded-full bg-white/90 text-ink hover:bg-white"><X className="size-4" /></button>
            {m.type === "video" && <span className="absolute bottom-1 start-1 rounded bg-white/90 px-1.5 text-xs font-semibold text-ink">Video</span>}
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
