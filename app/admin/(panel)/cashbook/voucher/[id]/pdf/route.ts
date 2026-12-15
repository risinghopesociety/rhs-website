import { NextResponse, type NextRequest } from "next/server";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { siteSeals } from "@/lib/card-data";
import { getSite } from "@/lib/cms";
import { isoDmy } from "@/lib/case-ledger";
import { createClient } from "@/lib/supabase/server";
import { KIND_TITLE, VOUCHER_COLS, caseLabels, loadLines, loadRefs, voucherSubject, type Voucher } from "@/lib/vouchers";
import { buildVoucherPdf } from "@/lib/voucher-pdf";

export const dynamic = "force-dynamic";

/** One voucher as a printable A4 page. Cash book or Charity entry staff only. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff();
  if (!staff?.role || !(hasModule(staff as never, "cashbook") || hasModule(staff as never, "donations"))) return new NextResponse("Not allowed", { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const db = await createClient();
  const { data } = await db.from("vouchers").select(VOUCHER_COLS).eq("id", id).maybeSingle();
  if (!data) return new NextResponse("Not found", { status: 404 });
  const v = data as Voucher;
  const lines = await loadLines(db, id);
  const [{ accName, headName }, cases, site, by] = await Promise.all([
    loadRefs(db), caseLabels(db, [v, ...lines]), getSite(),
    v.created_by ? db.from("profiles").select("full_name").eq("id", v.created_by).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const seals = await siteSeals(site);
  const rows: [string, string][] = [["Voucher no.", v.voucher_no], ["Date", isoDmy(v.voucher_date)], ["For", lines.length > 1 ? `${lines.length} lines (see below)` : voucherSubject(v, headName, cases)]];
  if (v.kind === "transfer") rows.push(["From account", accName.get(v.account_id) ?? ""], ["To account", accName.get(v.to_account_id ?? "") ?? ""]);
  else rows.push([v.kind === "receipt" ? "Received from" : "Paid to", v.party], [v.kind === "receipt" ? "Received in" : "Paid from", accName.get(v.account_id) ?? ""]);
  rows.push(["Details", v.details || "-"]);
  const pdf = await buildVoucherPdf({
    org: { name: site.name.en, tagline: site.tagline.en, phone: site.phone, email: site.email },
    title: KIND_TITLE[v.kind], no: v.voucher_no, date: isoDmy(v.voucher_date), status: v.status, rows, amount: Number(v.amount),
    preparedBy: (by.data as { full_name?: string } | null)?.full_name ?? "", receivedLabel: v.kind === "payment" ? "Received by" : v.kind === "receipt" ? "Received from" : "Received in account",
    generatedOn: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" }).format(new Date()),
    lines: lines.length > 1 ? lines.map((l) => ({ text: `${l.grant_id ? "Case " + (cases.get(l.grant_id)?.crn ?? "") : headName.get(l.head_id ?? "") ?? ""} - ${l.narration}`, amount: Number(l.amount) })) : undefined,
    notes: v.notes ? Object.entries(v.notes).map(([d, n]) => `${d} x ${n}`).join(", ") : undefined,
    signature: seals.signature, stamp: seals.stamp,
  });
  return new NextResponse(pdf as BodyInit, { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${v.voucher_no}.pdf"`, "cache-control": "private, no-store" } });
}
