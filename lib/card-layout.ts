/* SVG cannot wrap text by itself, so the card measures roughly and wraps in code.
   0.54 x font size per character is a safe average for Helvetica/Arial text (slightly generous so nothing overflows). */
export const textWidth = (s: string, size: number, spacing = 0) => s.length * (size * 0.54 + spacing);

export function wrapLines(text: string, size: number, maxWidth: number, maxLines: number): string[] {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, size) <= maxWidth) line = next;
    else { if (line) lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S{0,3}$/, "") + "…";
    return kept;
  }
  return lines;
}

/** The big name shrinks as it gets longer so it never runs into the edge. */
export const nameSize = (n: string) => (n.length > 38 ? 26 : n.length > 30 ? 31 : n.length > 22 ? 37 : 44);
/** One-line values on the back shrink for long emails or professions. */
export const oneLineSize = (v: string) => (v.length > 50 ? 16 : v.length > 42 ? 18 : v.length > 34 ? 20 : v.length > 28 ? 22 : 25);

export const STATUS_STYLE: Record<string, { label: string; dot: string; bg: string; bd: string; tx: string }> = {
  Active: { label: "ACTIVE", dot: "#2f8f3f", bg: "#e8f5ea", bd: "#2f8f3f", tx: "#14501f" },
  Expired: { label: "EXPIRED", dot: "#d9731c", bg: "#fff1e3", bd: "#d9731c", tx: "#7a3a07" },
  Banned: { label: "BANNED", dot: "#d23b2e", bg: "#fdeceb", bd: "#d23b2e", tx: "#8a1a10" },
  Underprocess: { label: "UNDER PROCESS", dot: "#e9a21b", bg: "#fdf1d6", bd: "#e9a21b", tx: "#7a5206" },
};
