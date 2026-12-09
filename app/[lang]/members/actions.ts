"use server";

import type { FormState } from "@/lib/action-types";
import { dobToIso, effectiveStatus, isoToDmy } from "@/lib/format";
import { F, msgDuplicateMember, msgRegistered } from "@/lib/forms-i18n";
import { contactOf, isBot, isUniqueViolation, langOf, localizeErrors, logFail, pick } from "@/lib/forms-server";
import { t } from "@/lib/i18n";
import { cloudinaryConfigured, deletePrivatePhoto, uploadPrivatePhoto } from "@/lib/cloudinary";
import { sniffImage } from "@/lib/image-sniff";
import { lookupSchema, memberSchema } from "@/lib/schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";
import { buildCardData, siteSeals } from "@/lib/card-data";
import { allow, clientIp } from "@/lib/rate-limit";
import { getSite } from "@/lib/cms";

const MAX_PHOTO = 2 * 1024 * 1024;
const FIELDS = ["cnic", "dob", "fullName", "fatherName", "gender", "profession", "mobile", "email", "province", "membershipType", "address"];

export async function registerMemberAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const err = (key: keyof typeof F): FormState => ({ status: "error", message: t(F[key], lang) });
  if (isBot(fd)) return { status: "ok", message: "" };

  const parsed = memberSchema.safeParse(pick(fd, FIELDS));
  const errors = parsed.success ? {} : localizeErrors(parsed.error, lang);

  // Photo: required, real image bytes, small.
  const file = fd.get("photo");
  let photo: { bytes: Uint8Array; ext: string; mime: string } | null = null;
  if (file instanceof File && file.size > 0 && file.size <= MAX_PHOTO) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (kind) photo = { bytes, ...kind };
  }
  if (!photo) errors.photo = t(F.e_photo, lang);
  if (!parsed.success || !photo) return { status: "error", errors };

  if (!(await verifyTurnstile(String(fd.get("cf-turnstile-response") ?? "") || null))) return err("e_human");

  const db = createAdminClient();
  if (!db) { logFail("register: SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is missing in Vercel"); return err("e_server"); }
  if (!cloudinaryConfigured()) { logFail("register: CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET is missing in Vercel"); return err("e_server"); }
  if (!(await allow(db, `register:ip:${await clientIp()}`, 20))) return err("e_rate");
  const m = parsed.data;
  const contact = await contactOf();

  // Already registered?
  const existing = await db.from("members").select("registration_no, full_name").eq("cnic", m.cnic).maybeSingle();
  if (existing.error) { logFail("register: reading members table", existing.error); return err("e_server"); }
  if (existing.data) {
    return { status: "error", message: msgDuplicateMember(lang, existing.data.full_name, existing.data.registration_no, contact), data: { duplicate: "1", name: existing.data.full_name, ref: existing.data.registration_no, phone: contact.phone, email: contact.email } };
  }

  const now = new Date();
  const prefix = `RHS-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-`;
  const num = await db.rpc("next_number", { p_prefix: prefix });
  if (num.error || typeof num.data !== "string") { logFail("register: next_number function (run migrations 0001 and 0002)", num.error); return err("e_server"); }
  const regNo = num.data;

  // The photo is stored as a PRIVATE Cloudinary file; the database keeps only its id.
  let photoId: string;
  try {
    photoId = await uploadPrivatePhoto(photo.bytes, photo.mime, `members/${regNo}`);
  } catch (e) {
    logFail("register: Cloudinary photo upload failed", { message: e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e) });
    return err("e_server");
  }

  const ins = await db.from("members").insert({
    registration_no: regNo,
    cnic: m.cnic,
    dob: dobToIso(m.dob),
    full_name: m.fullName,
    father_name: m.fatherName,
    gender: m.gender,
    profession: m.profession,
    email: m.email || null,
    mobile: m.mobile,
    province: m.province,
    address: m.address,
    membership_type: m.membershipType,
    photo_url: photoId,
  });
  if (ins.error) {
    await deletePrivatePhoto(photoId);
    if (isUniqueViolation(ins.error)) {
      const again = await db.from("members").select("registration_no, full_name").eq("cnic", m.cnic).maybeSingle();
      if (again.data) return { status: "error", message: msgDuplicateMember(lang, again.data.full_name, again.data.registration_no, contact), data: { duplicate: "1", name: again.data.full_name, ref: again.data.registration_no, phone: contact.phone, email: contact.email } };
    }
    logFail("register: inserting into members", ins.error);
    return err("e_server");
  }
  return { status: "ok", message: msgRegistered(lang, m.fullName, regNo, contact), data: { regNo } };
}

/** Public lookup by CNIC + date of birth. Returns only non-sensitive fields (no photo, address, phone or email). */
export async function verifyMemberAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const err = (key: keyof typeof F): FormState => ({ status: "error", message: t(F[key], lang) });
  const parsed = lookupSchema.safeParse(pick(fd, ["cnic", "dob"]));
  if (!parsed.success) return { status: "error", errors: localizeErrors(parsed.error, lang) };
  if (!(await verifyTurnstile(String(fd.get("cf-turnstile-response") ?? "") || null))) return err("e_human");

  const db = createAdminClient();
  if (!db) { logFail("verify: SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is missing in Vercel"); return err("e_server"); }
  const { cnic, dob } = parsed.data;
  // Stops someone who knows a CNIC from trying every date of birth.
  if (!(await allow(db, `verify:cnic:${cnic}`, 10)) || !(await allow(db, `verify:ip:${await clientIp()}`, 40))) return err("e_rate");

  const res = await db
    .from("members")
    .select("registration_no, full_name, designation, membership_type, status, valid_upto, gender, mobile, address, profession, email, admin_comments, registered_on, photo_url")
    .eq("cnic", cnic)
    .eq("dob", dobToIso(dob))
    .maybeSingle();
  if (res.error) { logFail("verify: reading members", res.error); return err("e_server"); }
  if (!res.data) return err("e_notfound"); // same answer whether the CNIC or the date was wrong

  const don = await db.from("charity_donations").select("donated_on, amount, method, reference, valid_upto, days_added").eq("cnic", cnic).order("donated_on", { ascending: false });
  if (don.error) { logFail("verify: reading donations", don.error); return err("e_server"); }
  const donations = (don.data ?? []).map((d) => ({ date: isoToDmy(d.donated_on), amount: Number(d.amount), method: d.method ?? undefined, reference: d.reference ?? undefined, validUpto: d.valid_upto ? isoToDmy(d.valid_upto) : undefined, daysAdded: d.days_added ?? undefined }));
  const shown = effectiveStatus(res.data.status, res.data.valid_upto);
  // Like the old site: a card is shown for Active, Expired and Banned members (its badge says which). New (Underprocess) and rejected requests get a status message instead.
  const site = await getSite();
  const seals = await siteSeals(site);
  const card = shown === "Active" || shown === "Expired" || shown === "Banned" ? await buildCardData(res.data, site, seals) : null;

  return {
    status: "ok",
    member: {
      regNo: res.data.registration_no,
      name: res.data.full_name,
      membership: res.data.membership_type,
      status: shown,
      validUpto: isoToDmy(res.data.valid_upto),
      cnic,
      donations,
      total: donations.reduce((s, d) => s + d.amount, 0),
      card,
      org: { name: site.name.en, tagline: site.tagline.en, address: site.location.en, phone: site.phone, email: site.email },
      signature: seals.signature,
      stamp: seals.stamp,
      photo: card?.photo ?? null,
    },
  };
}
