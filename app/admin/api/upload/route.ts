import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { signPublicUpload } from "@/lib/cloudinary";
import { checkUpload } from "@/lib/upload-rules";

const deny = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Staff ask for permission to upload one file. We check who they are and what the file is, choose its name, and return a one-time signature for Cloudinary. */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return deny(403, "Not allowed.");

  const staff = await getStaff();
  if (!staff?.role || !(["setup", "help", "members"] as const).some((m) => hasModule(staff as never, m))) return deny(403, "You do not have permission to upload.");

  const body = (await request.json().catch(() => null)) as { type?: unknown; size?: unknown; version?: unknown } | null;
  const check = checkUpload(body?.type, body?.size);
  if (!check.ok) return deny(400, check.error);
  if (check.kind === "apk" && !hasModule(staff as never, "setup")) return deny(403, "You do not have permission to upload.");

  // Photos and videos get a random name. An APK gets a readable one: app/Rising-Hope-Society-1.0.2-ab12cd34.apk (a file in Cloudinary "raw" keeps its extension).
  const version = typeof body?.version === "string" ? body.version.replace(/[^0-9A-Za-z.\-]/g, "").slice(0, 20) : "";
  const publicId = check.kind === "apk"
    ? `app/Rising-Hope-Society-${version || "app"}-${randomUUID().slice(0, 8)}.apk`
    : `content/${new Date().getUTCFullYear()}/${randomUUID()}`;

  const signed = signPublicUpload(check.kind, publicId);
  if (!signed) return deny(503, "Uploads are not set up yet (the Cloudinary keys are missing).");
  return NextResponse.json({ ...signed, kind: check.kind }, { headers: { "Cache-Control": "no-store" } });
}
