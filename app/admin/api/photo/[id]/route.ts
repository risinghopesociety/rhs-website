import { NextResponse, type NextRequest } from "next/server";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { privatePhotoBytes } from "@/lib/cloudinary";
import { createClient } from "@/lib/supabase/server";

/** Shows a member's private photo to signed-in staff only. The Cloudinary link stays on the server; the browser only ever sees this address. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff();
  if (!staff?.role || !hasModule(staff as never, "members")) return new NextResponse("Not allowed", { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });

  const { data } = await (await createClient()).from("members").select("photo_url").eq("id", id).maybeSingle();   // Row Level Security decides who may see this member
  const photo = await privatePhotoBytes(data?.photo_url);
  if (!photo) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(photo.bytes as BodyInit, { headers: { "Content-Type": photo.mime, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
