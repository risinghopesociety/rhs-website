/* Describes every piece of public content the staff can edit. The list page, the edit form and the save action
   are all generated from this, so adding a new kind of content later means adding one entry here. */

import { youtubeId } from "../youtube";

export type FieldKind = "bi" | "bi-area" | "image" | "date" | "number" | "bool" | "media" | "youtube" | "phone" | "email" | "link" | "year";
export type FieldSpec = { name: string; label: string; kind: FieldKind; required?: boolean; help?: string };
export type Entity = {
  key: string;
  title: string;
  singular: string;
  table: string;
  tags: string[];
  fields: FieldSpec[];
  titleField: string;
  imageField?: string;
  dateField?: string;
  order: { column: string; ascending: boolean };
  publicPaths: string[];
};

export const ENTITIES: Record<string, Entity> = {
  news: {
    key: "news", title: "News", singular: "news item", table: "news", tags: ["news"], titleField: "title", imageField: "image_url", dateField: "published_on",
    order: { column: "published_on", ascending: false }, publicPaths: ["news"],
    fields: [
      { name: "title", label: "Title", kind: "bi", required: true },
      { name: "body", label: "Text", kind: "bi-area", required: true },
      { name: "tag", label: "Tag (for example: Announcement)", kind: "bi" },
      { name: "image_url", label: "Photo", kind: "image" },
      { name: "published_on", label: "Date", kind: "date", required: true },
      { name: "is_published", label: "Show on the website", kind: "bool" },
    ],
  },
  stories: {
    key: "stories", title: "Stories", singular: "story", table: "stories", tags: ["stories"], titleField: "title", imageField: "image_url",
    order: { column: "created_at", ascending: false }, publicPaths: ["stories"],
    fields: [
      { name: "title", label: "Title", kind: "bi", required: true },
      { name: "body", label: "Story", kind: "bi-area", required: true },
      { name: "category", label: "Category (for example: Education)", kind: "bi" },
      { name: "location", label: "Location", kind: "bi" },
      { name: "image_url", label: "Photo", kind: "image" },
      { name: "is_published", label: "Show on the website", kind: "bool" },
    ],
  },
  team: {
    key: "team", title: "Team", singular: "team member", table: "team_members", tags: ["team"], titleField: "name", imageField: "photo_url",
    order: { column: "sort_order", ascending: true }, publicPaths: ["team"],
    fields: [
      { name: "name", label: "Name", kind: "bi", required: true },
      { name: "role_title", label: "Role", kind: "bi", required: true },
      { name: "bio", label: "Short bio", kind: "bi-area" },
      { name: "photo_url", label: "Photo", kind: "image" },
      { name: "phone", label: "Phone number (shown as a Call button)", kind: "phone" },
      { name: "whatsapp", label: "WhatsApp number (leave empty if same as phone)", kind: "phone" },
      { name: "email", label: "Email", kind: "email" },
      { name: "facebook", label: "Facebook link", kind: "link" },
      { name: "instagram", label: "Instagram link", kind: "link" },
      { name: "youtube", label: "YouTube link", kind: "link" },
      { name: "since_year", label: "With RHS since (year, for example 2019)", kind: "year" },
      { name: "city", label: "Area / city", kind: "bi" },
      { name: "qualification", label: "Qualification / profession", kind: "bi" },
      { name: "looks_after", label: "What this person looks after", kind: "bi-area" },
      { name: "sort_order", label: "Order (smaller shows first)", kind: "number" },
      { name: "is_published", label: "Show on the website", kind: "bool" },
    ],
  },
  work: {
    key: "work", title: "Our work", singular: "work item", table: "works", tags: ["works"], titleField: "title", imageField: "cover_url", dateField: "happened_on",
    order: { column: "happened_on", ascending: false }, publicPaths: ["work"],
    fields: [
      { name: "title", label: "Title", kind: "bi", required: true },
      { name: "summary", label: "Short summary", kind: "bi" },
      { name: "detail", label: "Full details", kind: "bi-area" },
      { name: "location", label: "Location", kind: "bi" },
      { name: "youtube_id", label: "YouTube video link", kind: "youtube" },
      { name: "cover_url", label: "Cover photo", kind: "image" },
      { name: "happened_on", label: "Date of the activity", kind: "date" },
      { name: "media", label: "Photos and videos", kind: "media", help: "Shown on the detail page." },
      { name: "is_published", label: "Show on the website", kind: "bool" },
    ],
  },
};

export type Bi = { en: string; ur: string };
export type ParseResult = { ok: true; data: Record<string, unknown> } | { ok: false; errors: string[] };

const urlOk = (v: string) => /^https:\/\/[^\s"'<>]+$/.test(v) || /^\/[^\s"'<>]*$/.test(v);

/** Turns submitted form values into a database row, checking every field. `get` reads one submitted value. */
export function buildPayload(entity: Entity, get: (name: string) => string | null): ParseResult {
  const data: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const f of entity.fields) {
    switch (f.kind) {
      case "bi":
      case "bi-area": {
        const en = (get(`${f.name}_en`) ?? "").trim();
        const ur = (get(`${f.name}_ur`) ?? "").trim();
        const max = f.kind === "bi" ? 200 : 20000;
        if (f.required && !en) errors.push(`${f.label} (English) is required`);
        if (en.length > max || ur.length > max) errors.push(`${f.label} is too long`);
        data[f.name] = f.required || en || ur ? ({ en, ur } satisfies Bi) : null;
        break;
      }
      case "image": {
        const v = (get(f.name) ?? "").trim();
        if (v && !urlOk(v)) errors.push(`${f.label}: the link is not valid`);
        data[f.name] = v || null;
        break;
      }
      case "youtube": {
        const v = (get(f.name) ?? "").trim();
        const id = v ? youtubeId(v) : null;
        if (v && !id) errors.push(`${f.label}: paste a YouTube video link`);
        data[f.name] = id;
        break;
      }
      case "phone": {
        const v = (get(f.name) ?? "").trim();
        if (v && !/^\+?[0-9][0-9 \-]{6,18}$/.test(v)) errors.push(`${f.label}: enter digits only, for example 0300 1234567`);
        data[f.name] = v || null;
        break;
      }
      case "email": {
        const v = (get(f.name) ?? "").trim();
        if (v && (v.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) errors.push(`${f.label}: the email is not valid`);
        data[f.name] = v || null;
        break;
      }
      case "link": {
        const v = (get(f.name) ?? "").trim();
        if (v && (v.length > 300 || !/^https:\/\/[^\s"'<>]+$/.test(v))) errors.push(`${f.label}: paste the full link starting with https://`);
        data[f.name] = v || null;
        break;
      }
      case "year": {
        const v = (get(f.name) ?? "").trim();
        if (v && !/^(19|20)\d{2}$/.test(v)) errors.push(`${f.label}: enter a 4 digit year`);
        data[f.name] = v || null;
        break;
      }
      case "date": {
        const v = (get(f.name) ?? "").trim();
        if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) errors.push(`${f.label}: the date is not valid`);
        if (!v && f.required) errors.push(`${f.label} is required`);
        data[f.name] = v || null;
        break;
      }
      case "number": {
        const v = (get(f.name) ?? "").trim();
        const n = v === "" ? 0 : Number(v);
        if (!Number.isInteger(n) || n < -100000 || n > 100000) errors.push(`${f.label}: enter a whole number`);
        data[f.name] = n;
        break;
      }
      case "bool":
        data[f.name] = get(f.name) === "on";
        break;
      case "media": {
        let arr: unknown = [];
        try { arr = JSON.parse(get(f.name) || "[]"); } catch { errors.push(`${f.label}: unreadable list`); }
        const clean: { type: "image" | "video"; url: string }[] = [];
        if (Array.isArray(arr)) {
          if (arr.length > 60) errors.push(`${f.label}: at most 60 items`);
          for (const m of arr) {
            const ok = m && typeof m === "object" && (m.type === "image" || m.type === "video") && typeof m.url === "string" && urlOk(m.url);
            if (ok) clean.push({ type: m.type, url: m.url });
            else errors.push(`${f.label}: one item is not valid`);
          }
        }
        data[f.name] = clean;
        break;
      }
    }
  }
  return errors.length ? { ok: false, errors: [...new Set(errors)] } : { ok: true, data };
}
