import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { buildPublicUpload, type SignedUpload, type UploadKind } from "./cloudinary-sign";
import { sniffImage } from "./image-sniff";

/* All files live on Cloudinary (https://cloudinary.com).
   - Website photos, videos, the signature and the Android app file are PUBLIC: staff upload them straight from the browser
     using a one-time signature made here (the secret never leaves the server).
   - Member photos are PRIVATE ("authenticated" delivery): only this server can build a working link, and it never gives that link to a browser. */

function config() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return null;
  cloudinary.config({ cloud_name: cloud, api_key: key, api_secret: secret, secure: true });
  return { cloud, key, secret };
}

export const cloudinaryConfigured = () => config() !== null;

/** Public files must come from our own Cloudinary account. */
export function ownPublicPrefix(): string | null {
  const c = config();
  return c ? `https://res.cloudinary.com/${c.cloud}/` : null;
}

export type { SignedUpload, UploadKind } from "./cloudinary-sign";

export function signPublicUpload(kind: UploadKind, publicId: string): SignedUpload | null {
  const c = config();
  return c ? buildPublicUpload(kind, publicId, c) : null;
}

/* ───────── private member photos ───────── */

/** Stores a member photo as a private file. Returns its id (e.g. "members/RHS-2026-12-01"). */
export async function uploadPrivatePhoto(bytes: Uint8Array, mime: string, publicId: string): Promise<string> {
  if (!config()) throw new Error("Cloudinary is not configured");
  const dataUri = `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
  const res = await cloudinary.uploader.upload(dataUri, { public_id: publicId, type: "authenticated", resource_type: "image", overwrite: false, allowed_formats: ["jpg", "png", "webp"] });
  return res.public_id as string;
}

export async function deletePrivatePhoto(publicId: string) {
  if (!config()) return;
  await cloudinary.uploader.destroy(publicId, { type: "authenticated", resource_type: "image", invalidate: true }).catch(() => undefined);
}

/** The photo's bytes, fetched on the server through a signed link. Null when missing, too big, or not a real image. */
export async function privatePhotoBytes(publicId: string | null | undefined, maxBytes = 2 * 1024 * 1024): Promise<{ bytes: Uint8Array; mime: string } | null> {
  if (!publicId || !config() || !/^[\w\-./]+$/.test(publicId)) return null;
  try {
    const url = cloudinary.url(publicId, { type: "authenticated", sign_url: true, secure: true, resource_type: "image" });
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const kind = sniffImage(bytes);
    return kind && bytes.length <= maxBytes ? { bytes, mime: kind.mime } : null;
  } catch {
    return null;
  }
}

const dataUrl = (b: { bytes: Uint8Array; mime: string }) => `data:${b.mime};base64,${Buffer.from(b.bytes).toString("base64")}`;
const CARD_MAX = 600 * 1024;

/** Member photo as a data URL for the membership card (so the card can be exported as an image or PDF). */
export async function privatePhotoDataUrl(publicId: string | null | undefined): Promise<string | null> {
  const p = await privatePhotoBytes(publicId, CARD_MAX);
  return p ? dataUrl(p) : null;
}

/** The office stamp as a data URL. Unlike the signature it keeps its transparent background (it is drawn over the card). Falls back to the built-in stamp. */
export async function stampDataUrl(url: string | null | undefined): Promise<string> {
  const { DEFAULT_STAMP } = await import("./stamp-default");
  const prefix = ownPublicPrefix();
  if (!url || !prefix || !url.startsWith(prefix)) return DEFAULT_STAMP;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return DEFAULT_STAMP;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (!sniffImage(bytes) || bytes.length > 4 * 1024 * 1024) return DEFAULT_STAMP;
    const sharp = (await import("sharp")).default;
    const png = await sharp(bytes).rotate().resize({ width: 400, height: 400, fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
    return dataUrl({ bytes: new Uint8Array(png), mime: "image/png" });
  } catch {
    return DEFAULT_STAMP;
  }
}

/** A public image (the signature) as a data URL. Only files from our own Cloudinary account are fetched. */
export async function publicImageDataUrl(url: string | null | undefined): Promise<string | null> {
  const prefix = ownPublicPrefix();
  if (!url || !prefix || !url.startsWith(prefix)) return null;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind || bytes.length > 4 * 1024 * 1024) return null;
    // A transparent signature would show as a black box on the card (and in JPEG/PDF exports), so put it on white first.
    try {
      const sharp = (await import("sharp")).default;
      const flat = await sharp(bytes).rotate().flatten({ background: "#ffffff" }).resize({ width: 600, withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
      return dataUrl({ bytes: new Uint8Array(flat), mime: "image/png" });
    } catch {
      return bytes.length <= CARD_MAX ? dataUrl({ bytes, mime: kind.mime }) : null;
    }
  } catch {
    return null;
  }
}

/** A project photo as a small JPEG for the PDF report (pdf-lib reads only JPEG and PNG, so WebP and others are converted). Own Cloudinary files only. */
export async function projectPhotoJpeg(url: string | null | undefined): Promise<Uint8Array | null> {
  const prefix = ownPublicPrefix();
  if (!url || !prefix || !url.startsWith(prefix)) return null;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (!sniffImage(bytes) || bytes.length > 12 * 1024 * 1024) return null;
    const sharp = (await import("sharp")).default;
    const out = await sharp(bytes).rotate().flatten({ background: "#ffffff" }).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

/* ───────── self test (Admin → System check) ───────── */
const errText = (e: unknown) => {
  const x = e as { message?: string; error?: { message?: string }; http_code?: number } | undefined;
  return x?.error?.message ?? x?.message ?? String(e);
};

export type Step = { step: string; ok: boolean; detail?: string };

/** Checks the keys, stores a 1-pixel private test photo, reads it back through a signed link, and deletes it. */
export async function cloudinarySelfTest(): Promise<Step[]> {
  const c = config();
  if (!c) return [{ step: "Keys are present", ok: false, detail: "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET is missing (or the site was not redeployed after adding them)." }];
  const out: Step[] = [{ step: "Keys are present", ok: true }];
  try {
    await cloudinary.api.ping();
    out.push({ step: "Cloudinary accepts the keys", ok: true });
  } catch (e) {
    out.push({ step: "Cloudinary accepts the keys", ok: false, detail: errText(e) });
    return out;
  }
  const id = `health/check-${Date.now()}`;
  const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
  try {
    await uploadPrivatePhoto(png, "image/png", id);
    out.push({ step: "A private photo can be stored", ok: true });
  } catch (e) {
    out.push({ step: "A private photo can be stored", ok: false, detail: errText(e) });
    return out;
  }
  const back = await privatePhotoBytes(id);
  out.push(back ? { step: "…and read back through a signed link", ok: true } : { step: "…and read back through a signed link", ok: false, detail: "Cloudinary stored it but refused to deliver it. In Cloudinary: Settings → Security, check that restricted delivery is not blocking images." });
  await deletePrivatePhoto(id);
  out.push({ step: "Test photo removed", ok: true });
  return out;
}
