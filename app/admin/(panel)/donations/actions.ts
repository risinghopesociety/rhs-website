"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModule } from "@/lib/admin/auth";
import { audit, flash, safeTerm } from "@/lib/admin/util";
import { CNIC_RE, formatCnic, todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { readExtras, saveExtras } from "@/lib/voucher-extras";

const schema = z.object({
  who: z.string().trim().max(40),
  donor_name: z.string().trim().max(120),
  amount: z.coerce.number().positive().max(1_000_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  method: z.string().trim().max(60),
  reference: z.string().trim().max(120),
  note: z.string().trim().max(500),
  account: z.union([z.string().uuid(), z.literal("")]),
});
const BACK = "/admin/donations";

export async function addDonation(formData: FormData) {
  const staff = await requireModule("donations");
  const parsed = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(formData.get(k) ?? "")])));
  if (!parsed.success) flash(BACK, "error", "Check the amount and date.");
  const v = parsed.data;
  if (v.date > todayKarachi()) flash(BACK, "error", "The donation date cannot be in the future.");

  const ex = readExtras(formData, v.amount);
  if (!ex.ok) flash(BACK, "error", ex.error);
  const db = await createClient();
  let memberId: string | null = null;
  if (v.who) {
    // "who" is a CNIC or a registration number. Only safe characters ever reach the query.
    const cnic = formatCnic(v.who);
    const key = CNIC_RE.test(cnic) ? { col: "cnic", val: cnic } : /^[A-Za-z0-9-]{3,30}$/.test(v.who) ? { col: "registration_no", val: v.who.toUpperCase() } : null;
    if (!key) flash(BACK, "error", "Enter a CNIC (00000-0000000-0) or a registration number.");
    const { data } = await db.from("members").select("id").eq(key!.col, key!.val).maybeSingle();
    if (!data) flash(BACK, "error", "No member found with that CNIC or registration number.");
    memberId = data!.id;
  } else if (v.donor_name.length < 2) {
    flash(BACK, "error", "For a non-member donor, enter the donor's name.");
  }

  const { data, error } = await db.rpc("add_donation", {
    p_member_id: memberId, p_amount: v.amount, p_date: v.date,
    p_method: v.method || null, p_reference: v.reference || null, p_note: v.note || null,
    p_donor_name: memberId ? null : v.donor_name, p_cnic: null, p_account: v.account || null,
  });
  if (error) flash(BACK, "error", "Could not save the donation. Nothing was recorded.");

  const r = data as { voucher_no?: string; valid_upto: string | null; days_added: number; reactivated: boolean; below_minimum: boolean };
  if (ex.ok && r.voucher_no) {
    const { data: vv } = await db.from("vouchers").select("id").eq("voucher_no", r.voucher_no).maybeSingle();
    if (vv) await saveExtras(vv.id, ex);
  }
  await audit(staff.id, "add_donation", "charity_donations", null, { memberId, amount: v.amount, date: v.date });
  revalidatePath(BACK);
  // A member's donation goes straight to the thank-you page (WhatsApp, email, letter).
  let thankId: string | null = null;
  if (memberId) {
    const { data: last } = await db.from("charity_donations").select("id").eq("member_id", memberId).eq("donated_on", v.date).eq("amount", v.amount).order("created_at", { ascending: false }).limit(1).maybeSingle();
    thankId = last?.id ?? null;
  }
  const effect = !memberId ? "" : r.below_minimum ? " Below the smallest rule, so the membership date did not change." : ` Membership now valid up to ${r.valid_upto?.split("-").reverse().join("-")} (+${r.days_added} days${r.reactivated ? ", member reactivated" : ""}).`;
  flash(thankId ? `/admin/donations/thank/${thankId}` : BACK, "ok", `Donation of Rs. ${v.amount.toLocaleString("en-PK")} recorded.${effect}`);
}

export type FoundMember = { registration_no: string; full_name: string; cnic: string };

export async function findMembers(term: string): Promise<FoundMember[]> {
  await requireModule("donations");
  const q = safeTerm(String(term));
  if (q.length < 2) return [];
  const { data } = await (await createClient()).from("members").select("registration_no, full_name, cnic")
    .or(`full_name.ilike.%${q}%,cnic.ilike.%${q}%,mobile.ilike.%${q}%,registration_no.ilike.%${q}%`).limit(8);
  return data ?? [];
}
