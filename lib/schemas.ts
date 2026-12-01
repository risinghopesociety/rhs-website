import { z } from "zod";
import { CNIC_RE, MOBILE_RE, dobToIso, formatCnic, formatDob, formatMobile } from "./format";
import { OPTIONS } from "./forms-i18n";

/* Error "messages" below are keys into forms-i18n F (e_*), turned into English/Urdu text by the action. */

const oneOf = (list: readonly { value: string }[]) => z.string().refine((v) => list.some((o) => o.value === v), "e_choice");
const text = (min: number, max: number, key = "e_required") => z.string().trim().min(min, key).max(max, key);

const cnic = z.string().transform(formatCnic).refine((v) => CNIC_RE.test(v), "e_cnic");
const dob = z.string().transform(formatDob).refine((v) => dobToIso(v) !== null, "e_dob");
const mobile = z.string().transform(formatMobile).refine((v) => MOBILE_RE.test(v), "e_mobile");
const email = z.string().trim().max(200).refine((v) => v === "" || z.string().email().safeParse(v).success, "e_email");

export const memberSchema = z.object({
  cnic,
  dob,
  fullName: text(2, 120, "e_name"),
  fatherName: text(2, 120, "e_name"),
  gender: oneOf(OPTIONS.gender),
  profession: text(2, 80),
  mobile,
  email,
  province: oneOf(OPTIONS.province),
  membershipType: oneOf(OPTIONS.membership),
  address: text(5, 400),
});

export const grantSchema = z.object({
  cnic,
  dob,
  name: text(2, 120, "e_name"),
  fatherName: text(2, 120, "e_name"),
  gender: oneOf(OPTIONS.helpGender),
  email,
  mobile,
  helpType: oneOf(OPTIONS.help),
  amountRequired: z.coerce.number().refine((n) => Number.isFinite(n) && n > 0 && n <= 100_000_000, "e_amount"),
  address: text(5, 400),
});

export const lookupSchema = z.object({ cnic, dob });

export type FieldErrors = Record<string, string>;
