import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasModule, type Staff } from "./auth";

/**
 * Who may open a case: the person who manages charity help (every case), or the staff member the case is assigned to.
 * `owner: true` means "assigned to me": that person may only write the field verification report (see /admin/verifications),
 * nothing else on the case. Returns null when this person has nothing to do with the case.
 */
export async function caseAccess(staff: Staff & { role: string }, grantId: string): Promise<{ owner: boolean } | null> {
  if (hasModule(staff as Staff & { role: "super_admin" }, "help")) return { owner: false };
  if (!/^[0-9a-f-]{36}$/i.test(grantId)) return null;
  const db = createAdminClient();
  if (!db) return null;
  const { data } = await db.from("grant_requests").select("assigned_user").eq("id", grantId).maybeSingle();
  return data?.assigned_user && data.assigned_user === staff.id ? { owner: true } : null;
}
