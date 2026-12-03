"use client";

import { useState } from "react";
import { APK_TYPE } from "@/lib/upload-rules";
import { btn2Cls } from "./ui";

/** Picks an .apk, checks it really is one, uploads it straight to R2, and fills two hidden fields (link and size) for the form. */
export function ApkUpload({ version }: { version?: string }) {
  const [url, setUrl] = useState("");
  const [size, setSize] = useState(0);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  return (
    <div>
      <input type="hidden" name="apk_url" value={url} />
      <input type="hidden" name="size_bytes" value={size || ""} />
      <input id="apk-file" type="file" accept=".apk,application/vnd.android.package-archive" className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setErr(""); setUrl(""); setSize(0); setName("");
          const v = (document.getElementById("version_name") as HTMLInputElement | null)?.value ?? version ?? "";
          if (!/\.apk$/i.test(f.name)) { setErr("Please choose a file that ends in .apk."); return; }
          const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
          if (!(head[0] === 0x50 && head[1] === 0x4b)) { setErr("This file is not a valid APK."); return; }   // an APK is a ZIP file ("PK")
          setBusy(true);
          try {
            const ask = await fetch("/admin/api/upload", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: APK_TYPE, size: f.size, version: v }) });
            const info = (await ask.json().catch(() => ({}))) as { uploadUrl?: string; publicUrl?: string; error?: string };
            if (!ask.ok || !info.uploadUrl || !info.publicUrl) throw new Error(info.error ?? "Upload was refused.");
            const put = await fetch(info.uploadUrl, { method: "PUT", headers: { "content-type": APK_TYPE }, body: f });
            if (!put.ok) throw new Error("The file could not be stored. Check the R2 bucket's CORS setting.");
            setUrl(info.publicUrl); setSize(f.size); setName(f.name);
          } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); }
          finally { setBusy(false); }
        }} />
      <label htmlFor="apk-file" className={btn2Cls + " cursor-pointer"}>{busy ? "Uploading… please wait" : url ? "Choose a different APK" : "Choose APK file"}</label>
      {url && <p className="mt-2 font-medium text-green-deep" role="status">Uploaded: {name} ({(size / 1024 / 1024).toFixed(1)} MB)</p>}
      {err && <p role="alert" className="mt-2 font-medium text-danger">{err}</p>}
    </div>
  );
}
