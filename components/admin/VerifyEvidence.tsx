"use client";

import { useRef, useState } from "react";
import { Label, btn2Cls, inputCls } from "@/components/admin/ui";

const MAX = 5;

/** Shrinks a phone photo to about 1280 px so five of them fit in one upload. */
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.72));
    return blob ? new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" }) : file;
  } catch { return file; }
}

/** Photos taken during the visit (optional) and the place on Google Maps (optional). Put inside the verification form. */
export function VerifyEvidence() {
  const input = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [loc, setLoc] = useState("");

  async function picked(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    const files = Array.from(el.files ?? []).filter((f) => f.type.startsWith("image/")).slice(0, MAX);
    setMsg(el.files && el.files.length > MAX ? `Only ${MAX} photos can be sent. The first ${MAX} are kept.` : "");
    setBusy(true);
    const small = await Promise.all(files.map(shrink));
    const dt = new DataTransfer();
    small.forEach((f) => dt.items.add(f));
    el.files = dt.files;
    setPreviews((old) => { old.forEach(URL.revokeObjectURL); return small.map((f) => URL.createObjectURL(f)); });
    setBusy(false);
  }
  function here() {
    if (!navigator.geolocation) { setMsg("This phone cannot give its location. Paste a Google Maps link instead."); return; }
    setMsg("Finding your place…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoc(`${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`); setMsg("Location added. Make sure you are standing at the applicant's house."); },
      () => setMsg("Could not get the location. Allow location for this site, or paste a Google Maps link."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="photos">Photos of the visit (optional, up to {MAX})</Label>
        <input ref={input} id="photos" name="photos" type="file" accept="image/*" multiple onChange={picked} className="block w-full text-base file:me-3 file:min-h-11 file:rounded-full file:border file:border-line-strong file:bg-surface file:px-4 file:font-semibold" />
        {busy && <p className="mt-1 text-sm text-muted">Getting the photos ready…</p>}
        {previews.length > 0 && (
          <ul className="mt-2 grid grid-cols-3 gap-2">{previews.map((u) => (
            // eslint-disable-next-line @next/next/no-img-element
            <li key={u}><img src={u} alt="" className="aspect-square w-full rounded-lg object-cover" /></li>
          ))}</ul>
        )}
      </div>
      <div>
        <Label htmlFor="location">Location on Google Maps (optional)</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="location" name="location" value={loc} onChange={(e) => setLoc(e.target.value)} maxLength={300} placeholder="Paste a Google Maps link" className={`${inputCls} sm:flex-1`} dir="ltr" />
          <button type="button" onClick={here} className={`${btn2Cls} sm:shrink-0`}>Use my current location</button>
        </div>
      </div>
      {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
    </div>
  );
}
