import "server-only";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db";
import { withDbRetry } from "@/db/retry";
import { users } from "@/db/schema";
import { getHomePath } from "./roles";
import { getSession, type SessionPayload } from "./session";

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "student";
};

export const verifySession = cache(async (): Promise<SessionPayload> => {
  const session = await getSession();

  if (!session?.sub) {
    redirect("/signin");
  }

  return session;
});

export async function getCurrentUser(): Promise<SafeUser> {
  "use cache: private";

  const session = await getSession();
  if (!session?.sub) {
    redirect("/signin");
  }

  const [user] = await withDbRetry(() =>
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, session.sub))
      .limit(1),
  );

  if (!user) {
    redirect("/signin");
  }

  return user;
}

export async function requireAdmin(): Promise<SafeUser> {
  "use cache: private";

  const user = await getCurrentUser();
  if (user.role !== "admin") {
    redirect(getHomePath(user.role));
  }
  return user;
}

export async function requireStudent(): Promise<SafeUser> {
  "use cache: private";

  const user = await getCurrentUser();
  if (user.role !== "student") {
    redirect(getHomePath(user.role));
  }
  return user;
}
