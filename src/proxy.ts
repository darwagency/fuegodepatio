import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "fdp_crm_session";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/crm/login" || pathname.startsWith("/crm/login/")) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    const loginUrl = new URL("/crm/login", request.url);
    const nextPath = pathname === "/cotizador" ? `/crm/cotizador${search}` : `${pathname}${search}`;
    loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/crm/:path*", "/cotizador"],
};
