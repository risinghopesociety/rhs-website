/* Cloudinary can resize and re-encode a picture or video while it is delivered. Adding f_auto,q_auto to the address makes phones
   download a much smaller file (WebP/AVIF, MP4/WebM) with the same look. Addresses from anywhere else are returned unchanged. */

const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(v\d+\/.+)$/;

export function optimize(url: string | null | undefined, opts: { w?: number; h?: number; crop?: "fill" | "limit" } = {}): string {
  if (!url) return "";
  const m = CLOUDINARY.exec(url);
  if (!m) return url;
  const parts = ["f_auto", "q_auto"];
  if (opts.w) parts.push(`w_${Math.round(opts.w)}`);
  if (opts.h) parts.push(`h_${Math.round(opts.h)}`);
  if (opts.w || opts.h) parts.push(`c_${opts.crop ?? "limit"}`);
  return `${m[1]}${parts.join(",")}/${m[2]}`;
}
