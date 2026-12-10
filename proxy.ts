import { NextResponse, type NextRequest } from "next/server";

import { decrypt, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import {
  getHomePath,
  isPathInArea,
  protectedPaths,
  type AppRole,
} from "@/lib/auth/roles";

const authPaths = ["/signin", "/signup"];

function isProtectedPath(pathname: string) {
  return isPathInArea(pathname, protectedPaths);
}

function isAuthPath(pathname: string) {
  return isPathInArea(pathname, authPaths);
}

function redirectForRole(role: AppRole, request: NextRequest) {
  return NextResponse.redirect(new URL(getHomePath(role), request.url));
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

  // Students have no home area (getHomePath("student") is "/signin"), so
  // bouncing them away from auth pages would loop. Only admins are
  // redirected away from /signin and /signup.
  if (isAuthPath(pathname) && session?.sub && session.role === "admin") {
    return redirectForRole(session.role, request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
