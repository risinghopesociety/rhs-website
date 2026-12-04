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
  Active: { label: "ACTIVE", dot: "#008a05", bg: "#e6f4e6", bd: "#008a05", tx: "#006c04" },
  Expired: { label: "EXPIRED", dot: "#6a6a6a", bg: "#f2f2f2", bd: "#c1c1c1", tx: "#3f3f3f" },
  Banned: { label: "BANNED", dot: "#c13515", bg: "#fdeceb", bd: "#c13515", tx: "#8a1a10" },
  Underprocess: { label: "UNDER PROCESS", dot: "#ff385c", bg: "#fff1f3", bd: "#ff385c", tx: "#e00b41" },
};
