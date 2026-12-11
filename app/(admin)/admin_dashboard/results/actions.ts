"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";

type ActionResult = { ok: true } | { ok: false; error: string };

const attemptIdSchema = z.uuid();

export async function deleteResultAction(
  attemptId: string,
): Promise<ActionResult> {
  // Outside the try/catch below: requireAdmin redirects non-admins by
  // throwing, and catching that would swallow the redirect.
  await requireAdmin();

  if (!attemptIdSchema.safeParse(attemptId).success) {
    return { ok: false, error: "This result no longer exists." };
  }

  let deleted: { id: string }[];
  try {
    // Only submitted attempts are results. The status guard also stops a
    // crafted call from deleting an in-progress attempt, and `.returning`
    // makes a second delete of the same row report zero rows instead of
    // a false success. attempt_answers and proctoring_events cascade.
    deleted = await db
      .delete(examAttempts)
      .where(
        and(
          eq(examAttempts.id, attemptId),
          eq(examAttempts.status, "submitted"),
        ),
      )
      .returning({ id: examAttempts.id });
  } catch {
    return { ok: false, error: "Could not delete this result. Please try again." };
  }

  // Refresh even when nothing was deleted, so a stale row (already deleted
  // elsewhere) disappears from this admin's view.
  revalidatePath("/admin_dashboard/results");

  if (deleted.length === 0) {
    return { ok: false, error: "This result no longer exists." };
  }

  return { ok: true };
}
