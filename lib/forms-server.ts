import "server-only";
import type { ZodError } from "zod";
import { F, type Contact } from "./forms-i18n";
import { isLocale, t, type Locale } from "./i18n";
import { getSite } from "./cms";

export const langOf = (fd: FormData): Locale => {
  const v = String(fd.get("lang") ?? "en");
  return isLocale(v) ? v : "en";
};

/** Reads the named fields from FormData as plain strings. */
export const pick = (fd: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")])) as Record<string, string>;

/** Turns zod issues (whose messages are keys like "e_cnic") into { field: "localized text" }. */
export function localizeErrors(error: ZodError, lang: Locale): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    if (out[field]) continue;
    const key = issue.message as keyof typeof F;
    out[field] = t(F[key in F ? key : "e_required"], lang);
  }
  return out;
}

export const isBot = (fd: FormData) => String(fd.get("website") ?? "") !== "";

export async function contactOf(): Promise<Contact> {
  const site = await getSite();
  return { phone: site.phone, email: site.email };
}

/** Postgres unique-violation. */
export const isUniqueViolation = (e: { code?: string } | null) => e?.code === "23505";

/** Writes WHY a form failed to the server log (Vercel -> Logs), never to the visitor. Only codes and messages, no personal data. */
export function logFail(step: string, e?: { code?: string; message?: string } | null) {
  console.error(`[rhs] ${step}${e ? ` | ${e.code ?? ""} ${e.message ?? ""}` : ""}`);
}
