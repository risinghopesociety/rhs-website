import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const DENOMS = [5000, 1000, 500, 100, 50, 20, 10, 5, 2, 1] as const;

/** Urdu narration and the count of currency notes that come with a voucher form. */
export function readExtras(fd: FormData, total: number): { ok: true; narration_ur: string; notes: Record<string, number> | null } | { ok: false; error: string } {
  const narration_ur = String(fd.get("narration_ur") ?? "").trim().slice(0, 300);
  let notes: Record<string, number> | null = null;
  const raw = String(fd.get("notes") ?? "");
  if (raw) {
    try {
      const o = JSON.parse(raw) as Record<string, unknown>, out: Record<string, number> = {};
      let sum = 0;
      for (const d of DENOMS) {
        const n = Number(o[String(d)] ?? 0);
        if (!Number.isInteger(n) || n < 0 || n > 100000) return { ok: false, error: "The note counts are not valid." };
        if (n) { out[String(d)] = n; sum += n * d; }
      }
      if (sum) {
        if (sum !== Math.round(total)) return { ok: false, error: `The currency notes add up to Rs. ${sum.toLocaleString("en-PK")}, but the voucher amount is Rs. ${Math.round(total).toLocaleString("en-PK")}. Correct the notes or clear them.` };
        notes = out;
      }
    } catch { return { ok: false, error: "The note counts are not valid." }; }
  }
  return { ok: true, narration_ur, notes };
}

export async function saveExtras(voucherId: string, e: { narration_ur: string; notes: Record<string, number> | null }) {
  if (!e.narration_ur && !e.notes) return;
  const db = createAdminClient();
  if (db) await db.from("vouchers").update({ narration_ur: e.narration_ur, notes: e.notes }).eq("id", voucherId);
}
