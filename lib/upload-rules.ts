const MB = 1024 * 1024;

/** What the admin may upload to the public media bucket. The server decides the file name and extension, never the browser. */
export const UPLOAD_TYPES = {
  "image/jpeg": { ext: "jpg", max: 10 * MB, kind: "image" },
  "image/png": { ext: "png", max: 10 * MB, kind: "image" },
  "image/webp": { ext: "webp", max: 10 * MB, kind: "image" },
  "video/mp4": { ext: "mp4", max: 60 * MB, kind: "video" },
  "video/webm": { ext: "webm", max: 60 * MB, kind: "video" },
  "application/vnd.android.package-archive": { ext: "apk", max: 150 * MB, kind: "apk" },
} as const;

export type UploadCheck = { ok: true; ext: string; kind: "image" | "video" | "apk" } | { ok: false; error: string };

export const APK_TYPE = "application/vnd.android.package-archive";

export function checkUpload(type: unknown, size: unknown): UploadCheck {
  if (typeof type !== "string" || !(type in UPLOAD_TYPES)) return { ok: false, error: "Only JPG, PNG, WebP images, MP4 or WebM videos and Android APK files are allowed." };
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) return { ok: false, error: "The file is empty." };
  const rule = UPLOAD_TYPES[type as keyof typeof UPLOAD_TYPES];
  if (size > rule.max) return { ok: false, error: `That file is too large (limit ${Math.round(rule.max / MB)} MB).` };
  return { ok: true, ext: rule.ext, kind: rule.kind };
}
