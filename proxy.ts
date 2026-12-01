import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["en", "ur"];

/** Sends "/" and any path without a language prefix to /en or /ur. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;

  const saved = request.cookies.get("rhs_lang")?.value;
  const accept = request.headers.get("accept-language")?.toLowerCase() ?? "";
  const locale = saved && LOCALES.includes(saved) ? saved : accept.startsWith("ur") ? "ur" : "en";

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|images|admin|.*\\..*).*)"],
};
