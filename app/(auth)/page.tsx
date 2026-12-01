import { redirect } from "next/navigation";

import { getHomePath } from "@/lib/auth/roles";
import { getSession } from "@/lib/auth/session";

export default async function AuthPage() {
  const session = await getSession();

  if (!session?.sub) {
    redirect("/signin");
  }

  redirect(getHomePath(session.role));
}
