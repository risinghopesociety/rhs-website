import type { PDFFont } from "pdf-lib";

/** Standard PDF fonts only know Western characters. Anything else (e.g. Urdu) becomes "?" instead of crashing. */
export const winAnsi = (s: string) =>
  String(s ?? "")
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u00B7/g, "-")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");

/** Free text for a PDF: keeps the Western letters and drops Urdu (shown on the website) instead of printing question marks. Line breaks are kept. */
export const latinOnly = (s: string) =>
  String(s ?? "").split(/\r?\n/).map((l) => winAnsi(l).replace(/\?+/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");

/** Breaks text into lines that fit `maxWidth` (in PDF points) for the given font and size. */
export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = winAnsi(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) line = next;
    else { if (line) lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}
