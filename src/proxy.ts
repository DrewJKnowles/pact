import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function proxy(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (MUTATING.has(request.method) && site && site !== "same-origin" && site !== "none") {
    return new NextResponse("Cross-site request blocked", { status: 403 });
  }

  const { pathname } = request.nextUrl;
  const publicPath = pathname === "/login" || pathname === "/api/auth/logout";
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!publicPath && !hasSession) {
    if (pathname.startsWith("/api/")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
