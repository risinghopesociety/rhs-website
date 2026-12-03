import type { MetadataRoute } from "next";

const SLUGS = ["", "/app", "/members", "/donate", "/help", "/work", "/news", "/stories", "/team", "/contact", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rhs-pk.vercel.app";
  return ["en", "ur"].flatMap((l) => SLUGS.map((s) => ({ url: `${site}/${l}${s}`, changeFrequency: "weekly" as const })));
}
