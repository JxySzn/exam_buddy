import { redirect } from "next/navigation";

import { getHomePath } from "@/lib/auth/roles";
import { getSession } from "@/lib/auth/session";

// This route only redirects based on the session cookie, so it may block.
export const instant = false;

export default async function AuthPage() {
  const session = await getSession();

  if (!session?.sub) {
    redirect("/signin");
  }

  redirect(getHomePath(session.role));
}
