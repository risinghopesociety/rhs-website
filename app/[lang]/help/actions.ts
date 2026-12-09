"use server";

import type { CaseView, FormState } from "@/lib/action-types";
import { dobToIso } from "@/lib/format";
import { F, msgCase, msgDuplicateCase } from "@/lib/forms-i18n";
import { contactOf, isBot, isUniqueViolation, langOf, localizeErrors, logFail, pick } from "@/lib/forms-server";
import { t } from "@/lib/i18n";
import { grantSchema, lookupSchema } from "@/lib/schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";
import { allow, clientIp } from "@/lib/rate-limit";

const FIELDS = ["cnic", "dob", "name", "fatherName", "gender", "email", "mobile", "helpType", "amountRequired", "address"];

export async function submitHelpAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const err = (key: keyof typeof F): FormState => ({ status: "error", message: t(F[key], lang) });
  if (isBot(fd)) return { status: "ok", message: "" };

  const parsed = grantSchema.safeParse(pick(fd, FIELDS));
  if (!parsed.success) return { status: "error", errors: localizeErrors(parsed.error, lang) };
  if (!(await verifyTurnstile(String(fd.get("cf-turnstile-response") ?? "") || null))) return err("e_human");

  const db = createAdminClient();
  if (!db) {
    logFail("help: SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is missing in Vercel");
    return err("e_server");
  }
  if (!(await allow(db, `help:ip:${await clientIp()}`, 20))) return err("e_rate");
  const g = parsed.data;
  const contact = await contactOf();

  // One open case per person. Closed or rejected cases do not block a new request.
  const findOpen = () =>
    db.from("grant_requests").select("crn, name").eq("cnic", g.cnic).neq("status", "Closed").neq("decision", "Rejected").limit(1).maybeSingle();
  const open = await findOpen();
  if (open.error) { logFail("help: reading grant_requests", open.error); return err("e_server"); }
  if (open.data) return { status: "error", message: msgDuplicateCase(lang, open.data.name, open.data.crn, contact), data: { duplicate: "1", name: open.data.name, ref: open.data.crn, phone: contact.phone, email: contact.email } };

  const now = new Date();
  const num = await db.rpc("next_number", { p_prefix: `CRN-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-` });
  if (num.error || typeof num.data !== "string") { logFail("help: next_number function (run migrations 0001 and 0002)", num.error); return err("e_server"); }
  const crn = num.data;

  const ins = await db.from("grant_requests").insert({
    crn,
    cnic: g.cnic,
    dob: dobToIso(g.dob),
    name: g.name,
    father_name: g.fatherName,
    gender: g.gender,
    email: g.email || null,
    mobile: g.mobile,
    address: g.address,
    help_type: g.helpType,
    amount_required: g.amountRequired,
  });
  if (ins.error) {
    if (isUniqueViolation(ins.error)) {
      const again = await findOpen();
      if (again.data) return { status: "error", message: msgDuplicateCase(lang, again.data.name, again.data.crn, contact), data: { duplicate: "1", name: again.data.name, ref: again.data.crn, phone: contact.phone, email: contact.email } };
    }
    logFail("help: inserting into grant_requests", ins.error);
    return err("e_server");
  }
  return { status: "ok", message: msgCase(lang, g.name, crn, contact), data: { crn } };
}

/** Case status by CNIC + date of birth. Open cases first; if none are open, the closed ones. */
export async function helpStatusAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const err = (key: keyof typeof F): FormState => ({ status: "error", message: t(F[key], lang) });
  const parsed = lookupSchema.safeParse(pick(fd, ["cnic", "dob"]));
  if (!parsed.success) return { status: "error", errors: localizeErrors(parsed.error, lang) };
  if (!(await verifyTurnstile(String(fd.get("cf-turnstile-response") ?? "") || null))) return err("e_human");

  const db = createAdminClient();
  if (!db) return err("e_server");
  if (!(await allow(db, `track:cnic:${parsed.data.cnic}`, 10)) || !(await allow(db, `track:ip:${await clientIp()}`, 40))) return err("e_rate");
  const res = await db
    .from("grant_requests")
    .select("crn, name, created_at, verification_note, help_type, amount_required, amount_approved, status, decision, decision_note, assigned_to, assigned_contact")
    .eq("cnic", parsed.data.cnic)
    .eq("dob", dobToIso(parsed.data.dob))
    .order("created_at", { ascending: false });
  if (res.error) return err("e_server");
  if (!res.data?.length) return { ...err("e_notfound"), notFound: true };

  const view = (r: (typeof res.data)[number]): CaseView => ({
    crn: r.crn,
    name: r.name,
    // shown as dd-mm-yyyy, in Pakistan time
    appliedOn: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(r.created_at)).replace(/\//g, "-"),
    verificationNote: r.verification_note ?? "",
    helpType: r.help_type ?? "",
    amountRequired: Number(r.amount_required),
    amountApproved: r.amount_approved === null ? null : Number(r.amount_approved),
    status: r.status === "Closed" && r.decision === "Approved" ? "Completed" : r.status,
    decision: r.decision,
    decisionNote: r.decision_note,
    assignedTo: r.assigned_to,
    assignedContact: r.assigned_contact,
  });
  const open = res.data.filter((r) => r.status.toLowerCase() !== "closed");
  return { status: "ok", cases: (open.length ? open : res.data).map(view), contact: await contactOf() };
}
