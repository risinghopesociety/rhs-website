import "server-only";
export { sniffImage } from "./r2-sniff";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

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
  const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
  return getSignedUrl(c.client, new GetObjectCommand({ Bucket: c.bucket, Key: key }), { expiresIn: seconds });
}
