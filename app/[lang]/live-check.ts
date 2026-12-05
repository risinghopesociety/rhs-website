"use server";

import { contactOf } from "@/lib/forms-server";
import { cnicSchemaValue } from "@/lib/live-cnic";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";

export type Dup = { name: string; ref: string; phone: string; email: string } | null;

/** Live check while the visitor types a CNIC: is this person already a member / do they already have an open case? */
export async function liveCnicCheck(kind: "member" | "help", cnicRaw: string): Promise<Dup> {
  const cnic = cnicSchemaValue(cnicRaw);
  if (!cnic) return null;
  const db = createAdminClient();
  if (!db) return null;
  if (!(await allow(db, `live:${kind}:ip:${await clientIp()}`, 60))) return null;
  const contact = await contactOf();
  if (kind === "member") {
    const r = await db.from("members").select("registration_no, full_name").eq("cnic", cnic).maybeSingle();
    return r.data ? { name: r.data.full_name, ref: r.data.registration_no, ...contact } : null;
  }
  // Same rule as submit: only Closed or Rejected cases allow a new request.
  const r = await db.from("grant_requests").select("crn, name").eq("cnic", cnic).neq("status", "Closed").neq("decision", "Rejected").limit(1).maybeSingle();
  return r.data ? { name: r.data.name, ref: r.data.crn, ...contact } : null;
}
