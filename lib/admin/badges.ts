import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasModule, type Staff } from "./auth";

/** Numbers shown on menu items (like unread messages). Key = menu href. Zero or missing = no number. */
export const getBadges = cache(async function getBadges(s: Pick<Staff, "id" | "role" | "modules">): Promise<Record<string, number>> {
  const db = await createClient();
  const head = async (table: string, f: (q: any) => any): Promise<number> => { // eslint-disable-line @typescript-eslint/no-explicit-any
    try { const { count } = await f(db.from(table).select("*", { count: "exact", head: true })); return count ?? 0; } catch { return 0; }
  };
  const sup = s.role === "super_admin";
  const [msgs, members, edits, fresh, vreq, mine] = await Promise.all([
    hasModule(s, "messages") ? head("contact_messages", (q) => q.eq("is_read", false)) : 0,
    hasModule(s, "members") ? head("members", (q) => q.eq("status", "Underprocess")) : 0,
    sup ? head("member_change_requests", (q) => q.eq("status", "Pending")) : 0,
    hasModule(s, "help") ? head("grant_requests", (q) => q.eq("status", "New").eq("decision", "")) : 0,
    sup ? head("voucher_requests", (q) => q.eq("status", "Pending")) : 0,
    (async () => {
      const adb = createAdminClient();
      if (!adb) return 0;
      try { const { count } = await adb.from("grant_requests").select("*", { count: "exact", head: true }).eq("assigned_user", s.id).eq("status", "Assigned").eq("verification_status", ""); return count ?? 0; } catch { return 0; }
    })(),
  ]);
  const out: Record<string, number> = {
    "/admin/messages": msgs,
    "/admin/members": members + edits,
    "/admin/help": fresh,
    "/admin/cashbook/requests": vreq,
    "/admin/verifications": mine,
  };
  return Object.fromEntries(Object.entries(out).filter(([, n]) => n > 0));
});
