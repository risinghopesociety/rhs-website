import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** The link in the reset email lands here: swap the one-time code for a short session, then show the new-password page. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const to = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));
  if (!code || !process.env.NEXT_PUBLIC_SUPABASE_URL) return to("/admin/login?e=link");
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? to("/admin/login?e=link") : to("/admin/reset");
}
