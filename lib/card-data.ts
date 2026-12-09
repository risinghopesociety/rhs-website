import "server-only";
import type { CardData } from "./card-types";
import type { SiteSettings } from "./content";
import { privatePhotoDataUrl, publicImageDataUrl, stampDataUrl } from "./cloudinary";
import { effectiveStatus, isoToDmy } from "./format";

export type MemberRow = {
  registration_no: string; full_name: string; designation: string | null; membership_type: string; status: string; valid_upto: string | null;
  gender: string | null; mobile: string | null; address: string | null; profession: string | null; email: string | null;
  admin_comments: string | null; registered_on: string | null; photo_url: string | null;
};

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://rhs-pk.vercel.app").replace(/\/+$/, "");

const longDate = (iso: string | null) =>
  new Date(iso ? `${iso.slice(0, 10)}T12:00:00Z` : Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });

/** Everything the card shows. Card text is English; photo and signature are embedded as data URLs. */
export async function siteSeals(site: SiteSettings): Promise<{ signature: string | null; stamp: string }> {
  const [signature, stamp] = await Promise.all([publicImageDataUrl(site.signatureUrl), stampDataUrl(site.stampUrl)]);
  return { signature, stamp };
}

export async function buildCardData(m: MemberRow, site: SiteSettings, seals?: { signature: string | null; stamp: string }): Promise<CardData> {
  const [photo, { signature, stamp }] = await Promise.all([privatePhotoDataUrl(m.photo_url), seals ?? siteSeals(site)]);
  return {
    orgName: site.name.en,
    orgTagline: site.tagline.en,
    orgPhone: site.phone,
    orgEmail: site.email,
    regNo: m.registration_no,
    fullName: m.full_name,
    designation: m.designation ?? "",
    membershipType: m.membership_type,
    status: effectiveStatus(m.status, m.valid_upto),
    validUpto: isoToDmy(m.valid_upto),
    gender: m.gender ?? "",
    mobile: m.mobile ?? "",
    address: m.address ?? "",
    profession: m.profession ?? "",
    email: m.email ?? "",
    remarks: m.admin_comments ?? "",
    issuedOn: longDate(m.registered_on),
    photo,
    signature,
    stamp,
    verifyUrl: `${SITE_URL}/en/members#verify`,
  };
}

