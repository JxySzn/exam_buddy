import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  finalizeAttempt,
  getAttemptForStudent,
  recordGazeStrike,
  recordProctoringEvent,
  type ProctoringEventType,
} from "@/lib/exams/attempts";
import { deleteSession, getSession } from "@/lib/auth/session";

const LOGGABLE_EVENTS: ProctoringEventType[] = [
  "tab_hidden",
  "window_blur",
  "face_lost",
  "page_close",
];

export async function POST(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const session = await getSession();
  if (!session?.sub || session.role !== "student") {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { attemptId } = await params;
  const context = await getAttemptForStudent(attemptId, session.sub);
  if (!context) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { attempt, exam } = context;
  if (attempt.status === "submitted") {
    await deleteSession();
    return Response.json({ submitted: true });
  }

  const body = await request.json().catch(() => ({}));
  const violation = (body as { violation?: unknown }).violation;
  const detail = (body as { detail?: unknown }).detail;

  let gazeStrikes: number | undefined;
  if (violation === "gaze_away") {
    gazeStrikes = await recordGazeStrike(
      attemptId,
      typeof detail === "string" ? detail : undefined,
    );
  } else if (
    typeof violation === "string" &&
    LOGGABLE_EVENTS.includes(violation as ProctoringEventType)
  ) {
    await recordProctoringEvent(attemptId, violation as ProctoringEventType);
  }

  const now = Date.now();
  const graceMs = Math.max(5, exam.graceSeconds) * 1000;
  const awayMs = now - attempt.lastSeenAt.getTime();

  // Server-side safety net: if this heartbeat arrives after a gap longer than
  // the grace window (closed tab, crash, network drop), finalize the attempt.
  if (exam.autoSubmitOnLeave && awayMs > graceMs) {
    await recordProctoringEvent(
      attemptId,
      "timeout",
      `Heartbeat gap of ${Math.round(awayMs / 1000)}s (grace ${exam.graceSeconds}s).`,
    );
    await finalizeAttempt(attemptId, { auto: true, reason: "timeout" });
    await deleteSession();
    return Response.json({ submitted: true, reason: "timeout" });
  }

  await db
    .update(examAttempts)
    .set({ lastSeenAt: new Date() })
    .where(eq(examAttempts.id, attemptId));

  return Response.json({
    ok: true,
    ...(gazeStrikes !== undefined ? { gazeStrikes } : {}),
  });
}
