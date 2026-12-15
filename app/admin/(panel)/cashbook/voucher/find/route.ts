import { NextResponse, type NextRequest } from "next/server";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";

/** "Open" on a voucher screen: go to the voucher with this number. */
export async function GET(req: NextRequest) {
  const staff = await getStaff();
  // A relative Location keeps the visitor on the host they came from.
  const home = (p: string) => new NextResponse(null, { status: 303, headers: { location: p } });
  if (!staff?.role || !(hasModule(staff as never, "cashbook") || hasModule(staff as never, "donations"))) return home("/admin?e=forbidden");
  const prefix = (req.nextUrl.searchParams.get("prefix") ?? "").toUpperCase();
  const raw = (req.nextUrl.searchParams.get("no") ?? "").trim().toUpperCase();
  const digits = raw.replace(/\D/g, "");
  if (!["PV", "RV", "TV"].includes(prefix) || !digits || digits.length > 9) return home("/admin/cashbook?error=" + encodeURIComponent("Enter a voucher number."));
  const no = /^[A-Z]{2}-\d+$/.test(raw) ? raw.replace(/\d+$/, digits.padStart(6, "0")) : `${prefix}-${digits.padStart(6, "0")}`;
  const { data } = await (await createClient()).from("vouchers").select("id").eq("voucher_no", no).maybeSingle();
  return data ? home(`/admin/cashbook/voucher/${data.id}`) : home("/admin/cashbook?error=" + encodeURIComponent(`Voucher ${no} was not found.`));
}
