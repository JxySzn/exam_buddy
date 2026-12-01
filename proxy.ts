import { NextResponse, type NextRequest } from "next/server";

import { decrypt, SESSION_COOKIE_NAME } from "@/lib/auth/session";

const protectedPaths = ["/admin_dashboard", "/users"];
const authPaths = ["/signin", "/signup"];

function isProtectedPath(pathname: string) {
  return protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function isAuthPath(pathname: string) {
  return authPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function redirectForRole(role: "admin" | "student", request: NextRequest) {
  const destination = role === "admin" ? "/admin_dashboard" : "/exams";
  return NextResponse.redirect(new URL(destination, request.url));
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await decrypt(sessionCookie);

  if (isProtectedPath(pathname) && !session?.sub) {
    const signInUrl = new URL("/signin", request.url);
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (isAuthPath(pathname) && session?.sub) {
    return redirectForRole(session.role, request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
