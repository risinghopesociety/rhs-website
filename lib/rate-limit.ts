import "server-only";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
}

/** One attempt against `key`. true = allowed, false = over the limit. If the database cannot answer, we say no (safer than letting everything through). */
export async function allow(db: SupabaseClient, key: string, max: number, windowSeconds = 3600): Promise<boolean> {
  const { data, error } = await db.rpc("hit_rate_limit", { p_key: key, p_max: max, p_window: `${windowSeconds} seconds` });
  return !error && data === true;
}
