import {
  finalizeAttempt,
  getAttemptForStudent,
  recordProctoringEvent,
  type ProctoringEventType,
} from "@/lib/exams/attempts";
import { isSubmitReason } from "@/lib/exams/types";
import { deleteSession, getSession } from "@/lib/auth/session";

const VIOLATION_EVENTS: ProctoringEventType[] = [
  "tab_hidden",
  "window_blur",
  "face_lost",
  "gaze_away",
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

  const body = await request.json().catch(() => ({}));
  const rawReason = (body as { reason?: unknown }).reason;
  const queryReason = new URL(request.url).searchParams.get("reason");
  const reason = isSubmitReason(rawReason)
    ? rawReason
    : isSubmitReason(queryReason)
      ? queryReason
      : "manual";

  if (context.attempt.status === "submitted") {
    await deleteSession();
    return Response.json({
      ok: true,
      submitted: true,
      alreadySubmitted: true,
      score: context.attempt.score ?? 0,
    });
  }

  if (reason !== "manual") {
    if (VIOLATION_EVENTS.includes(reason as ProctoringEventType)) {
      await recordProctoringEvent(attemptId, reason as ProctoringEventType);
    }
    await recordProctoringEvent(attemptId, "auto_submitted", `reason=${reason}`);
  }

  const result = await finalizeAttempt(attemptId, {
    auto: reason !== "manual",
    reason,
  });

  if (!result) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  await deleteSession();

  return Response.json({
    ok: true,
    submitted: true,
    score: result.score,
    alreadySubmitted: result.alreadySubmitted,
  });
}
