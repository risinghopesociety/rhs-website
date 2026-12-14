import { NextResponse, type NextRequest } from "next/server";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { siteSeals } from "@/lib/card-data";
import { getSite } from "@/lib/cms";
import { isoDmy } from "@/lib/case-ledger";
import { buildThankLetterPdf } from "@/lib/thank-pdf";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The thank-you letter PDF for one charity received. Staff with the Charity entry part only. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff();
  if (!staff?.role || !hasModule(staff as never, "donations")) return new NextResponse("Not allowed", { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const db = await createClient();
  const { data: d } = await db.from("charity_donations").select("id, member_id, donor_name, cnic, amount, donated_on, method").eq("id", id).maybeSingle();
  if (!d) return new NextResponse("Not found", { status: 404 });
  const { data: m } = d.member_id ? await db.from("members").select("full_name, cnic, valid_upto").eq("id", d.member_id).maybeSingle() : { data: null };
  const site = await getSite();
  const seals = await siteSeals(site);
  const pdf = await buildThankLetterPdf({
    org: { name: site.name.en, tagline: site.tagline.en, phone: site.phone, email: site.email },
    member: { name: m?.full_name ?? d.donor_name ?? "", cnic: m?.cnic ?? d.cnic ?? "" },
    amount: Number(d.amount), method: d.method ?? "", date: isoDmy(d.donated_on), validUpto: m?.valid_upto ? isoDmy(m.valid_upto) : "",
    ref: `RHS-CHR-${d.donated_on.slice(0, 4)}-${d.id.slice(0, 4).toUpperCase()}`,
    generatedOn: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" }).format(new Date()),
    signature: seals.signature, stamp: seals.stamp,
  });
  return new NextResponse(pdf as BodyInit, { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="RHS-thank-you-${d.id.slice(0, 8)}.pdf"`, "cache-control": "private, no-store" } });
}
