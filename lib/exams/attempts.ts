import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  attemptAnswers,
  examAttempts,
  exams,
  proctoringEventTypeEnum,
  proctoringEvents,
  questionOptions,
  questions,
  type Exam,
  type ExamAttempt,
} from "@/db/schema";

export type ProctoringEventType =
  (typeof proctoringEventTypeEnum.enumValues)[number];

type AttemptWithExam = {
  attempt: ExamAttempt;
  exam: Exam;
};

export async function getAttemptForStudent(
  attemptId: string,
  studentId: string,
): Promise<AttemptWithExam | null> {
  const [row] = await db
    .select({ attempt: examAttempts, exam: exams })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(
      and(
        eq(examAttempts.id, attemptId),
        eq(examAttempts.studentId, studentId),
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function recordProctoringEvent(
  attemptId: string,
  type: ProctoringEventType,
  detail?: string,
) {
  await db.insert(proctoringEvents).values({
    attemptId,
    type,
    detail: detail ?? null,
  });
}

/**
 * Increments the persisted look-away counter for an attempt and logs the
 * event. The counter lives on the server so reloading the page cannot reset
 * the student's warnings.
 */
export async function recordGazeStrike(attemptId: string, detail?: string) {
  const [row] = await db
    .update(examAttempts)
    .set({ gazeStrikes: sql`${examAttempts.gazeStrikes} + 1` })
    .where(eq(examAttempts.id, attemptId))
    .returning({ gazeStrikes: examAttempts.gazeStrikes });

  await recordProctoringEvent(attemptId, "gaze_away", detail);
  return row?.gazeStrikes ?? 0;
}

async function computeScore(attempt: ExamAttempt) {
  const rows = await db
    .select({
      points: questions.points,
      optionIsCorrect: questionOptions.isCorrect,
      answerId: attemptAnswers.id,
    })
    .from(questions)
    .leftJoin(
      attemptAnswers,
      and(
        eq(attemptAnswers.questionId, questions.id),
        eq(attemptAnswers.attemptId, attempt.id),
      ),
    )
    .leftJoin(
      questionOptions,
      eq(questionOptions.id, attemptAnswers.selectedOptionId),
    )
    .where(eq(questions.examId, attempt.examId));

  let score = 0;
  let totalPoints = 0;
  let correctCount = 0;
  let answeredCount = 0;

  for (const row of rows) {
    totalPoints += row.points;
    if (row.answerId) answeredCount += 1;
    if (row.optionIsCorrect) {
      score += row.points;
      correctCount += 1;
    }
  }

  return { score, totalPoints, correctCount, answeredCount };
}

export type FinalizeResult = {
  attempt: ExamAttempt;
  score: number;
  alreadySubmitted: boolean;
};

/**
 * Marks an attempt as submitted and stores its score. Safe to call more than
 * once — a second call is a no-op that returns the already-submitted attempt.
 */
export async function finalizeAttempt(
  attemptId: string,
  options: { auto: boolean; reason?: string },
): Promise<FinalizeResult | null> {
  const [existing] = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId))
    .limit(1);

  if (!existing) return null;

  if (existing.status === "submitted") {
    return {
      attempt: existing,
      score: existing.score ?? 0,
      alreadySubmitted: true,
    };
  }

  const { score } = await computeScore(existing);

  const [updated] = await db
    .update(examAttempts)
    .set({
      status: "submitted",
      submittedAt: new Date(),
      autoSubmitted: options.auto,
      submitReason: options.reason ?? "manual",
      score,
      lastSeenAt: new Date(),
    })
    .where(
      and(
        eq(examAttempts.id, attemptId),
        eq(examAttempts.status, "in_progress"),
      ),
    )
    .returning();

  if (!updated) {
    const [row] = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);
    return row
      ? { attempt: row, score: row.score ?? 0, alreadySubmitted: true }
      : null;
  }

  return { attempt: updated, score, alreadySubmitted: false };
}

/**
 * Creates an attempt the first time a student opens an exam, or returns the
 * existing one. Enforces the leave-grace rule server-side: if the last time we
 * saw this student was longer ago than the grace window, the attempt is
 * auto-submitted instead of resumed.
 */
export async function getOrOpenAttempt(params: {
  examId: string;
  studentId: string;
  graceSeconds: number;
  autoSubmitOnLeave: boolean;
}): Promise<{ attempt: ExamAttempt; created: boolean }> {
  const { examId, studentId, graceSeconds, autoSubmitOnLeave } = params;

  const [existing] = await db
    .select()
    .from(examAttempts)
    .where(
      and(
        eq(examAttempts.examId, examId),
        eq(examAttempts.studentId, studentId),
      ),
    )
    .limit(1);

  if (!existing) {
    const [created] = await db
      .insert(examAttempts)
      .values({ examId, studentId })
      .returning();
    return { attempt: created, created: true };
  }

  if (existing.status === "submitted") {
    return { attempt: existing, created: false };
  }

  const graceMs = Math.max(5, graceSeconds) * 1000;
  const awayMs = Date.now() - existing.lastSeenAt.getTime();

  if (autoSubmitOnLeave && awayMs > graceMs) {
    await recordProctoringEvent(
      existing.id,
      "timeout",
      `Student was away for ${Math.round(awayMs / 1000)}s (grace ${graceSeconds}s).`,
    );
    const result = await finalizeAttempt(existing.id, {
      auto: true,
      reason: "timeout",
    });
    return { attempt: result?.attempt ?? existing, created: false };
  }

  const [touched] = await db
    .update(examAttempts)
    .set({ lastSeenAt: new Date() })
    .where(eq(examAttempts.id, existing.id))
    .returning();

  return { attempt: touched ?? existing, created: false };
}
