import type { MetadataRoute } from "next";
import { getWorks } from "@/lib/cms";

const SLUGS = ["", "/app", "/members", "/donate", "/help", "/work", "/news", "/stories", "/team", "/contact", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rhs-pk.vercel.app";
  let workIds: string[] = [];
  try {
    workIds = (await getWorks()).map((w) => w.id);
  } catch {
    /* the sitemap must still be served if the database is unreachable */
  }
  const paths = [...SLUGS, ...workIds.map((id) => `/work/${id}`)];
  return ["en", "ur"].flatMap((l) => paths.map((s) => ({ url: `${site}/${l}${s}`, changeFrequency: "weekly" as const })));
}
