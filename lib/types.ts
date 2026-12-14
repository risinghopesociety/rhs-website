import type { Bi } from "./i18n";

export type TeamMember = { id: string; name: Bi; role_title: Bi; bio: Bi | null; photo_url: string | null;
  phone?: string | null; whatsapp?: string | null; email?: string | null; facebook?: string | null; instagram?: string | null; youtube?: string | null;
  since_year?: string | null; city?: Bi | null; qualification?: Bi | null; looks_after?: Bi | null;
};
export type NewsItem = { id: string; title: Bi; body: Bi; image_url: string | null; published_on: string; tag?: Bi | null };
export type Story = { id: string; title: Bi; body: Bi; image_url: string | null; created_at: string; category?: Bi | null; location?: Bi | null };
export type MediaItem = { type: "image" | "video"; url: string };
export type Work = {
  id: string;
  title: Bi;
  summary: Bi | null;
  cover_url: string | null;
  media: MediaItem[];
  happened_on: string | null;
  location?: Bi | null;
  detail?: Bi | null;
  youtube_id?: string | null;
  /** Set when this item is a finished charity case (see lib/case-report.ts). */
  grant_id?: string | null;
};
export type Bank = {
  id: string;
  bank_name: string;
  account_title: string;
  account_no: string;
  iban: string | null;
  branch: string | null;
};
