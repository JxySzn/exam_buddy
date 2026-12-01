import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "session";

export type SessionRole = "admin" | "student";

export type SessionPayload = {
  sub: string;
  role: SessionRole;
  expiresAt: string;
};

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());
}

export async function decrypt(session: string | undefined = "") {
  try {
    const { payload } = await jwtVerify(session, getAuthSecret(), {
      algorithms: ["HS256"],
    });

    const sub = payload.sub;
    const role = payload.role;
    const expiresAt = payload.expiresAt;

    if (
      typeof sub !== "string" ||
      (role !== "admin" && role !== "student") ||
      typeof expiresAt !== "string"
    ) {
      return null;
    }

    return { sub, role, expiresAt } satisfies SessionPayload;
  } catch {
    return null;
  }
}

export async function createSession(userId: string, role: SessionRole) {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const session = await encrypt({
    sub: userId,
    role,
    expiresAt: expiresAt.toISOString(),
  });
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return decrypt(session);
}
