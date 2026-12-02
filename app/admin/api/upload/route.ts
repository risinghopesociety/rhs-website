import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getStaff } from "@/lib/admin/auth";
import { presignMediaUpload } from "@/lib/r2";
import { checkUpload } from "@/lib/upload-rules";

const deny = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Staff ask for permission to upload one file. We check who they are and what the file is, pick the name, and hand back a short-lived upload link. */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return deny(403, "Not allowed.");

  const staff = await getStaff();
  if (!staff?.role || !["super_admin", "editor"].includes(staff.role)) return deny(403, "You do not have permission to upload.");

  const body = (await request.json().catch(() => null)) as { type?: unknown; size?: unknown } | null;
  const check = checkUpload(body?.type, body?.size);
  if (!check.ok) return deny(400, check.error);

  const key = `content/${new Date().getUTCFullYear()}/${randomUUID()}.${check.ext}`;
  const signed = await presignMediaUpload(key, body!.type as string, body!.size as number);
  if (!signed) return deny(503, "Uploads are not set up yet (Cloudflare R2 public bucket keys are missing).");
  return NextResponse.json({ ...signed, kind: check.kind }, { headers: { "Cache-Control": "no-store" } });
}
