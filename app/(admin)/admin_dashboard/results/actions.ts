"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";

type ActionResult = { ok: true } | { ok: false; error: string };

type BulkDeleteResult =
  | { ok: true; deleted: number }
  | { ok: false; error: string };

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

export async function deleteResultsAction(
  attemptIds: string[],
): Promise<BulkDeleteResult> {
  // Outside the try/catch below, for the same redirect reason as above.
  await requireAdmin();

  const ids = Array.from(
    new Set(
      attemptIds.filter((id) => attemptIdSchema.safeParse(id).success),
    ),
  );

  if (ids.length === 0) {
    return { ok: false, error: "No results selected." };
  }

  let deleted: { id: string }[];
  try {
    // One statement, so the delete + cascades are atomic. `.returning`
    // reports the rows actually deleted: ids that were already deleted
    // elsewhere (or are not submitted) simply don't count.
    deleted = await db
      .delete(examAttempts)
      .where(
        and(
          inArray(examAttempts.id, ids),
          eq(examAttempts.status, "submitted"),
        ),
      )
      .returning({ id: examAttempts.id });
  } catch {
    return {
      ok: false,
      error: "Could not delete these results. Please try again.",
    };
  }

  // Refresh even when nothing was deleted, so stale rows disappear.
  revalidatePath("/admin_dashboard/results");

  if (deleted.length === 0) {
    return { ok: false, error: "These results no longer exist." };
  }

  return { ok: true, deleted: deleted.length };
}
