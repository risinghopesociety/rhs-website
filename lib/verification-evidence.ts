/** Helpers for the photos and the optional Google Maps location that come with a verification report. */
const HOSTS = ["google.com", "www.google.com", "maps.google.com", "maps.app.goo.gl", "goo.gl"];

/** "31.52,73.01" or a Google Maps link -> a clean https link. "" for empty, null when it is not a map location. */
export function cleanLocation(raw: string): string | null {
  const t = raw.trim().slice(0, 300);
  if (!t) return "";
  const m = t.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (m) {
    const lat = Number(m[1]), lng = Number(m[2]);
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 ? `https://www.google.com/maps?q=${lat},${lng}` : null;
  }
  try {
    const u = new URL(t);
    return u.protocol === "https:" && HOSTS.includes(u.hostname) ? u.toString() : null;
  } catch { return null; }
}
