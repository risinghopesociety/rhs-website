/** The thank-you message for a charity received: same words as the old website's WhatsApp / email message. */
export type ThankInput = { name: string; amount: number; method: string; date: string; validUpto: string; org: string; phone: string };

export function thankText(t: ThankInput): string {
  return [
    `Assalam-u-Alaikum Dear ${t.name},`,
    "",
    `Your charity of Rs. ${Math.round(t.amount).toLocaleString("en-PK")} has been received by ${t.org}.`,
    "",
    `Payment: ${t.method || "-"}`,
    `Date: ${t.date}`,
    `Valid Upto: ${t.validUpto || "-"}`,
    "",
    "Jazak Allah Khair!",
    "",
    t.org,
    t.phone,
  ].join("\n");
}

/** A Pakistani mobile (03xx...) as the international number WhatsApp wants (923xx...). Empty when it is not usable. */
export function waNumber(mobile: string | null | undefined): string {
  const d = String(mobile ?? "").replace(/\D/g, "");
  if (/^03\d{9}$/.test(d)) return "92" + d.slice(1);
  if (/^923\d{9}$/.test(d)) return d;
  if (/^3\d{9}$/.test(d)) return "92" + d;
  return "";
}

export const waLink = (mobile: string | null | undefined, text: string) => {
  const n = waNumber(mobile);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : "";
};

export const mailLink = (email: string | null | undefined, subject: string, text: string) =>
  email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : "";
