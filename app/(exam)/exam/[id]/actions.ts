"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import {
  attemptAnswers,
  examAttempts,
  exams,
  questionOptions,
  questions,
} from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { getOrOpenAttempt } from "@/lib/exams/attempts";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Creates the attempt (once) and sends the student into the exam runner. */
export async function startExamAction(examId: string) {
  const session = await getSession();
  if (!session?.sub || session.role !== "student") {
    redirect("/signin");
  }
  if (!UUID_RE.test(examId)) {
    redirect("/student_dashboard");
  }

  const [exam] = await db
    .select()
    .from(exams)
    .where(eq(exams.id, examId))
    .limit(1);

  if (!exam || exam.status !== "live") {
    redirect("/student_dashboard");
  }

  await getOrOpenAttempt({
    examId: exam.id,
    studentId: session.sub,
    graceSeconds: exam.graceSeconds,
    autoSubmitOnLeave: exam.autoSubmitOnLeave,
  });

  redirect(`/exam/${exam.id}`);
}

type SaveAnswerInput = {
  attemptId: string;
  questionId: string;
  optionId: string | null;
};

/** Persists a single answer while the exam is in progress. */
export async function saveAnswerAction(input: SaveAnswerInput) {
  const session = await getSession();
  if (!session?.sub || session.role !== "student") {
    return { ok: false as const, error: "unauthorized" as const };
  }

  if (
    !UUID_RE.test(input.attemptId) ||
    !UUID_RE.test(input.questionId) ||
    (input.optionId !== null && !UUID_RE.test(input.optionId))
  ) {
    return { ok: false as const, error: "invalid" as const };
  }

  const [attempt] = await db
    .select()
    .from(examAttempts)
    .where(
      and(
        eq(examAttempts.id, input.attemptId),
        eq(examAttempts.studentId, session.sub),
      ),
    )
    .limit(1);

  if (!attempt || attempt.status !== "in_progress") {
    return { ok: false as const, error: "closed" as const };
  }

  const [question] = await db
    .select({ id: questions.id })
    .from(questions)
    .where(
      and(
        eq(questions.id, input.questionId),
        eq(questions.examId, attempt.examId),
      ),
    )
    .limit(1);

  if (!question) {
    return { ok: false as const, error: "invalid" as const };
  }

  if (input.optionId !== null) {
    const [option] = await db
      .select({ id: questionOptions.id })
      .from(questionOptions)
      .where(
        and(
          eq(questionOptions.id, input.optionId),
          eq(questionOptions.questionId, input.questionId),
        ),
      )
      .limit(1);

    if (!option) {
      return { ok: false as const, error: "invalid" as const };
    }
  }

  await db
    .insert(attemptAnswers)
    .values({
      attemptId: input.attemptId,
      questionId: input.questionId,
      selectedOptionId: input.optionId,
    })
    .onConflictDoUpdate({
      target: [attemptAnswers.attemptId, attemptAnswers.questionId],
      set: { selectedOptionId: input.optionId, updatedAt: new Date() },
    });

  return { ok: true as const };
}
