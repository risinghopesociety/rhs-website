/** Returns the CNIC in 00000-0000000-0 form when it has exactly 13 digits, otherwise null. */
export function cnicSchemaValue(raw: string): string | null {
  const d = String(raw ?? "").replace(/\D/g, "");
  return d.length === 13 ? `${d.slice(0, 5)}-${d.slice(5, 12)}-${d[12]}` : null;
}
