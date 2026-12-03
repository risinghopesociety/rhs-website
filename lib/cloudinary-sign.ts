import { v2 as cloudinary } from "cloudinary";

export type UploadKind = "image" | "video" | "apk";
export type SignedUpload = { uploadUrl: string; fields: Record<string, string | number> };

const FORMATS: Record<UploadKind, string | null> = { image: "jpg,png,webp", video: "mp4,webm", apk: null };

/** Everything the browser needs to upload ONE file straight to Cloudinary. Cloudinary rejects any change to these values. */
export function buildPublicUpload(kind: UploadKind, publicId: string, creds: { cloud: string; key: string; secret: string }, nowMs = Date.now()): SignedUpload {
  const params: Record<string, string | number> = { public_id: publicId, timestamp: Math.floor(nowMs / 1000), overwrite: "false" };
  const formats = FORMATS[kind];
  if (formats) params.allowed_formats = formats; // Cloudinary itself refuses other file types (SVG, HTML, ...)
  const signature = cloudinary.utils.api_sign_request(params, creds.secret);
  const resource = kind === "apk" ? "raw" : kind;
  return { uploadUrl: `https://api.cloudinary.com/v1_1/${creds.cloud}/${resource}/upload`, fields: { ...params, api_key: creds.key, signature } };
}
