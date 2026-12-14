import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

/** Redirect back to a page with a one-line message shown at the top. */
export function flash(path: string, kind: "ok" | "error", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message.slice(0, 300))}`);
}

/** Write to the audit log (server only; staff cannot edit it). Never blocks the action. */
export async function audit(actorId: string, action: string, entity: string, entityId: string | null, details?: Record<string, unknown>) {
  try {
    const db = createAdminClient();
    if (!db) return;
    await db.from("audit_log").insert({ actor_id: actorId, action, entity, entity_id: entityId, details: details ?? null });
  } catch {
    /* auditing must not break the admin's work */
  }
}

/** One line in a charity case's history (who did what, when). Never blocks the work if it cannot be written. */
export async function logCase(grantId: string, actor: { id: string; name: string }, kind: string, note = "") {
  try {
    const db = createAdminClient();
    if (!db) return;
    await db.from("case_events").insert({ grant_id: grantId, actor: actor.id, actor_name: actor.name, kind, note: note.slice(0, 500) });
  } catch {
    /* the history must not break the work */
  }
}

/** Keep user text safe inside a PostgREST filter (no commas, brackets, quotes or wildcards). */
export const safeTerm = (s: string) => s.replace(/[^\p{L}\p{N}\s@.\-]/gu, "").trim().slice(0, 60);

export const PAGE_SIZE = 25;
export const pageOf = (v: string | undefined) => Math.max(1, Math.min(10_000, parseInt(v ?? "1", 10) || 1));
