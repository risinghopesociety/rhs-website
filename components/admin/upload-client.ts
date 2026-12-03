"use client";

import { APK_TYPE } from "@/lib/upload-rules";

export type Uploaded = { kind: "image" | "video" | "apk"; url: string; bytes: number };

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

/**
 * 1) ask our server for a one-time signature (it checks who you are and what the file is),
 * 2) send the file straight to Cloudinary with it. Big videos never pass through our server.
 */
export async function uploadToCloudinary(file: File, opts: { apk?: boolean; version?: string } = {}): Promise<Uploaded> {
  const blob = opts.apk ? file : await shrink(file);
  const type = opts.apk ? APK_TYPE : blob.type || file.type;

  const ask = await fetch("/admin/api/upload", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, size: blob.size, version: opts.version }) });
  const info = (await ask.json().catch(() => ({}))) as { uploadUrl?: string; fields?: Record<string, string | number>; kind?: Uploaded["kind"]; error?: string };
  if (!ask.ok || !info.uploadUrl || !info.fields || !info.kind) throw new Error(info.error ?? "Upload was refused.");

  const form = new FormData();
  for (const [k, v] of Object.entries(info.fields)) form.append(k, String(v));
  form.append("file", blob, opts.apk ? file.name : "upload");
  const res = await fetch(info.uploadUrl, { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { secure_url?: string; bytes?: number; error?: { message?: string } };
  if (!res.ok || !json.secure_url) throw new Error(json.error?.message ? `Cloudinary: ${json.error.message}` : "The file could not be stored.");
  return { kind: info.kind, url: json.secure_url, bytes: json.bytes ?? blob.size };
}
