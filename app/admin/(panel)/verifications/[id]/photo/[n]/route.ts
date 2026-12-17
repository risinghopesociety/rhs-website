import { NextResponse, type NextRequest } from "next/server";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { privatePhotoBytes } from "@/lib/cloudinary";
import { createAdminClient } from "@/lib/supabase/admin";

/** A verification photo. Only the super admin, people with Charity case management, and the member the case was given to can see it. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const staff = await getStaff();
  if (!staff?.role || !/^[0-9a-f-]{36}$/i.test(id) || !/^\d$/.test(n)) return new NextResponse("Not found", { status: 404 });
  const db = createAdminClient();
  const { data: g } = await db?.from("grant_requests").select("assigned_user, verification_photos").eq("id", id).maybeSingle() ?? { data: null };
  if (!g || !(hasModule(staff, "help") || g.assigned_user === staff.id)) return new NextResponse("Not found", { status: 404 });
  const photo = await privatePhotoBytes(((g.verification_photos ?? []) as string[])[Number(n)], 2 * 1024 * 1024);
  if (!photo) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(photo.bytes), { headers: { "Content-Type": photo.mime, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
