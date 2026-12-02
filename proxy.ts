import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const LOCALES = ["en", "ur"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Staff area: English only, no language prefix. Just refresh the session.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return updateSession(request);

  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;

  // Public site: send "/" and any path without a language prefix to /en or /ur.
  const saved = request.cookies.get("rhs_lang")?.value;
  const accept = request.headers.get("accept-language")?.toLowerCase() ?? "";
  const locale = saved && LOCALES.includes(saved) ? saved : accept.startsWith("ur") ? "ur" : "en";

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|images|.*\\..*).*)"],
};
