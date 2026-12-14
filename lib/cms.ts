import "server-only";
import { createClient } from "@supabase/supabase-js";
import {
  defaultDonate, defaultHome, defaultPrivacy, defaultSite, defaultTerms,
  type DonateContent, type HomeContent, type LegalContent, type SiteSettings,
} from "./content";
import type { Bank, NewsItem, Story, TeamMember, Work } from "./types";

/**
 * Reads editable content from Supabase table `site_content` (key -> jsonb).
 * - Cached by Next.js and tagged, so saving in the admin panel can call
 *   revalidateTag("content:<key>") and the public page refreshes at once.
 * - If Supabase is not configured yet, or a key has no row, the defaults are used.
 */
async function getContent<T extends object>(key: string, fallback: T): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return fallback;

  try {
    const supabase = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, next: { tags: ["content", `content:${key}`], revalidate: 300 } }),
      },
    });
    const { data, error } = await supabase.from("site_content").select("data").eq("key", key).maybeSingle();
    if (error || !data?.data) return fallback;
    return { ...fallback, ...(data.data as Partial<T>) };
  } catch {
    return fallback;
  }
}

export const getSite = () => getContent<SiteSettings>("site", defaultSite);
export const getHome = () => getContent<HomeContent>("home", defaultHome);

export const getDonate = () => getContent<DonateContent>("donate", defaultDonate);
export const getPrivacy = () => getContent<LegalContent>("privacy", defaultPrivacy);
export const getTerms = () => getContent<LegalContent>("terms", defaultTerms);

/* ───────── lists (team, news, stories, work, banks) ───────── */
function publicClient(tags: string[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { tags, revalidate: 300 } }) },
  });
}

export async function getTeam(): Promise<TeamMember[]> {
  const db = publicClient(["content", "team"]);
  if (!db) return [];
  const full = await db.from("team_members").select("id,name,role_title,bio,photo_url,phone,whatsapp,email,facebook,instagram,youtube,since_year,city,qualification,looks_after").eq("is_published", true).order("sort_order");
  // Before migration 0014 is run the new columns do not exist: fall back to the basic list instead of an empty page.
  const { data } = full.error ? await db.from("team_members").select("id,name,role_title,bio,photo_url").eq("is_published", true).order("sort_order") : full;
  return (data ?? []) as TeamMember[];
}

export async function getNews(): Promise<NewsItem[]> {
  const db = publicClient(["content", "news"]);
  if (!db) return [];
  const { data } = await db.from("news").select("*").eq("is_published", true).order("published_on", { ascending: false });
  return (data ?? []) as NewsItem[];
}

export async function getStories(): Promise<Story[]> {
  const db = publicClient(["content", "stories"]);
  if (!db) return [];
  const { data } = await db.from("stories").select("*").eq("is_published", true).order("created_at", { ascending: false });
  return (data ?? []) as Story[];
}

export async function getWorks(): Promise<Work[]> {
  const db = publicClient(["content", "works"]);
  if (!db) return [];
  const { data } = await db.from("works").select("*").eq("is_published", true).order("happened_on", { ascending: false, nullsFirst: false });
  return (data ?? []) as Work[];
}

export async function getWork(id: string): Promise<Work | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = publicClient(["content", "works", `work:${id}`]);
  if (!db) return null;
  const { data } = await db.from("works").select("*").eq("id", id).eq("is_published", true).maybeSingle();
  return (data as Work | null) ?? null;
}

export async function getBanks(): Promise<Bank[]> {
  const db = publicClient(["content", "banks"]);
  if (!db) return [];
  const { data } = await db.from("bank_accounts").select("id,bank_name,account_title,account_no,iban,branch").eq("is_active", true).order("sort_order");
  return (data ?? []) as Bank[];
}

export type AppVersion = {
  version_name: string;
  version_code: number;
  apk_url: string;
  release_notes: { en?: string; ur?: string } | null;
  size_bytes: number | null;
  created_at: string;
};

/** The release the website's download button points to (null until an APK has been published). */
export async function getAppVersion(): Promise<AppVersion | null> {
  const db = publicClient(["content", "app"]);
  if (!db) return null;
  const { data } = await db.from("app_versions").select("version_name,version_code,apk_url,release_notes,size_bytes,created_at").eq("is_current", true).maybeSingle();
  return (data as AppVersion | null) ?? null;
}
