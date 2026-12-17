import { NextResponse } from "next/server";
import { siteSeals } from "@/lib/card-data";
import { buildCaseReportPdf } from "@/lib/case-report-pdf";
import { loadCaseReport } from "@/lib/case-report";
import { getSite, getWork } from "@/lib/cms";
import { privatePhotoBytes, projectPhotoJpeg } from "@/lib/cloudinary";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** The downloadable PDF profile of a case that is on air on the Our Work page. Anything else is a plain 404. */
export async function GET(_req: Request, { params }: { params: Promise<{ lang: string; id: string }> }) {
  const { id } = await params;
  const work = await getWork(id);
  const gid = (work as { grant_id?: string | null } | null)?.grant_id;
  const report = work && gid ? await loadCaseReport(gid, work.id) : null;
  if (!work || !report) return new NextResponse("Not found", { status: 404 });

  const site = await getSite();
  const seals = await siteSeals(site);
  // the project's photos (cover first, then the rest), at most six
  const urls = [...new Set([work.cover_url, ...((work.media ?? []) as { type: string; url: string }[]).filter((m) => m.type === "image").map((m) => m.url)].filter((u): u is string => !!u))].slice(0, 6);
  const photos = (await Promise.all(urls.map(projectPhotoJpeg))).filter((b): b is Uint8Array => !!b);
  // verification photos: only when the super admin allowed them for this case
  let verificationPhotos: Uint8Array[] = [];
  if (report.verificationPhotos > 0 && gid) {
    const ids = ((await createAdminClient()?.from("grant_requests").select("verification_photos").eq("id", gid).maybeSingle())?.data?.verification_photos ?? []) as string[];
    const sharp = (await import("sharp")).default;
    const got = (await Promise.all(ids.slice(0, 6).map((i) => privatePhotoBytes(i, 2 * 1024 * 1024)))).filter((p): p is NonNullable<typeof p> => !!p);
    // pdf-lib reads JPEG and PNG only, so every photo is turned into a small JPEG
    verificationPhotos = (await Promise.all(got.map(async (p): Promise<Uint8Array | null> => {
      try { return new Uint8Array(await sharp(p.bytes).rotate().flatten({ background: "#ffffff" }).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 72 }).toBuffer()); } catch { return null; }
    }))).filter((b) => b !== null) as Uint8Array[];
  }
  const pdf = await buildCaseReportPdf({
    caseNo: report.caseNo, timeline: report.timeline, verificationPhotos, verificationLocation: report.verificationLocation,
    org: { name: site.name.en, tagline: site.tagline.en, phone: site.phone, email: site.email },
    title: work.title.en || report.beneficiary.helpType.en,
    place: work.location?.en ?? "",
    detail: work.detail?.en || work.summary?.en || "",
    beneficiary: { name: report.beneficiary.name, cnic: report.beneficiary.cnic, helpType: report.beneficiary.helpType.en },
    appliedOn: report.appliedOn, assignedOn: report.assignedOn, completedOn: report.completedOn,
    assignedTo: report.assignedTo, assignedContact: report.assignedContact,
    verificationStatus: report.verificationStatus, verificationNote: report.verificationNote,
    amountApproved: report.amountApproved, ledger: report.ledger,
    generatedOn: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" }).format(new Date()),
    photos,
    signature: seals.signature, stamp: seals.stamp,
  });
  return new NextResponse(pdf as BodyInit, {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="RHS-case-report-${work.id.slice(0, 8)}.pdf"`, "cache-control": "public, max-age=300" },
  });
}
