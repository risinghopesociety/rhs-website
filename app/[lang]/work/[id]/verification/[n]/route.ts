import { NextResponse } from "next/server";
import { getWork } from "@/lib/cms";
import { privatePhotoBytes } from "@/lib/cloudinary";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** The "show photos" switch (migration 0019). Without that migration the photos are shown, as by default. */
async function photosAllowed(db: NonNullable<ReturnType<typeof createAdminClient>>, gid: string) {
  const r = await db.from("grant_requests").select("show_verification_photos").eq("id", gid).maybeSingle();
  return r.error ? true : r.data?.show_verification_photos !== false;
}

/** One verification photo of a case on air. Only when the super admin ticked "show verification photos" for that case. */
export async function GET(_req: Request, { params }: { params: Promise<{ lang: string; id: string; n: string }> }) {
  const { id, n } = await params;
  const work = await getWork(id);
  const gid = (work as { grant_id?: string | null } | null)?.grant_id;
  const db = createAdminClient();
  if (!work || !gid || !db || !/^\d$/.test(n)) return new NextResponse("Not found", { status: 404 });
  const { data: g } = await db.from("grant_requests").select("on_air, status, decision, verification_photos").eq("id", gid).maybeSingle();
  if (!g || !g.on_air || g.status !== "Closed" || g.decision !== "Approved" || !(await photosAllowed(db, gid))) return new NextResponse("Not found", { status: 404 });
  const photo = await privatePhotoBytes(((g.verification_photos ?? []) as string[])[Number(n)], 2 * 1024 * 1024);
  if (!photo) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(photo.bytes), { headers: { "Content-Type": photo.mime, "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
