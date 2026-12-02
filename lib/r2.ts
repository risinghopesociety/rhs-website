import "server-only";
import { sniffImage } from "./r2-sniff";
export { sniffImage };
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function config() {
  const { R2_ACCOUNT_ID: acc, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env;
  if (!acc || !id || !secret || !bucket) return null;
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${acc}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: id, secretAccessKey: secret },
  });
  return { client, bucket };
}

export const r2Configured = () => config() !== null;

export async function putPrivate(key: string, body: Uint8Array, contentType: string) {
  const c = config();
  if (!c) throw new Error("R2 not configured");
  await c.client.send(new PutObjectCommand({ Bucket: c.bucket, Key: key, Body: body, ContentType: contentType, CacheControl: "private, max-age=0" }));
}

export async function deleteObject(key: string) {
  const c = config();
  if (!c) return;
  await c.client.send(new DeleteObjectCommand({ Bucket: c.bucket, Key: key })).catch(() => undefined);
}

/** Short-lived link for admins to view a private object. */
export async function signedUrl(key: string, seconds = 300) {
  const c = config();
  if (!c) return null;
  return getSignedUrl(c.client, new GetObjectCommand({ Bucket: c.bucket, Key: key }), { expiresIn: seconds });
}

/* ───────── public media bucket (website photos and videos edited from the admin) ───────── */
function publicConfig() {
  const { R2_ACCOUNT_ID: acc, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: secret, R2_PUBLIC_BUCKET: bucket, R2_PUBLIC_URL: url } = process.env;
  if (!acc || !id || !secret || !bucket || !url) return null;
  const client = new S3Client({ region: "auto", endpoint: `https://${acc}.r2.cloudflarestorage.com`, credentials: { accessKeyId: id, secretAccessKey: secret } });
  return { client, bucket, publicUrl: url.replace(/\/+$/, "") };
}

export const mediaConfigured = () => publicConfig() !== null;

/** A 5-minute link the browser can PUT one file to directly (so big videos never pass through our server). */
export async function presignMediaUpload(key: string, contentType: string, size: number) {
  const c = publicConfig();
  if (!c) return null;
  const uploadUrl = await getSignedUrl(c.client, new PutObjectCommand({ Bucket: c.bucket, Key: key, ContentType: contentType, ContentLength: size }), { expiresIn: 300, signableHeaders: new Set(["content-type"]) }); // lock the file type too, not just its size
  return { uploadUrl, publicUrl: `${c.publicUrl}/${key}` };
}

/* ───────── images for the membership card (turned into data URLs so the card can be exported as PNG/PDF) ───────── */
const MAX_CARD_IMAGE = 600 * 1024;
const toDataUrl = (bytes: Uint8Array) => {
  const kind = sniffImage(bytes);
  return kind ? `data:${kind.mime};base64,${Buffer.from(bytes).toString("base64")}` : null;
};

/** A member's private photo, read from the private bucket. Returns null when missing, too big, or not a real image. */
export async function privateImageDataUrl(key: string | null | undefined): Promise<string | null> {
  const c = config();
  if (!c || !key) return null;
  try {
    const res = await c.client.send(new GetObjectCommand({ Bucket: c.bucket, Key: key }));
    if (!res.Body || (res.ContentLength ?? 0) > MAX_CARD_IMAGE) return null;
    return toDataUrl(await res.Body.transformToByteArray());
  } catch {
    return null;
  }
}

/** The signature image from the public media bucket. Only our own media address is allowed (so this cannot be pointed elsewhere). */
export async function publicImageDataUrl(url: string | null | undefined): Promise<string | null> {
  const base = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (!url || !base || !url.startsWith(base + "/")) return null;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    return bytes.length > MAX_CARD_IMAGE ? null : toDataUrl(bytes);
  } catch {
    return null;
  }
}
