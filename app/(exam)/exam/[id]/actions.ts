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
  users,
} from "@/db/schema";
import { createSession, getSession } from "@/lib/auth/session";
import { examLoginSchema, type ExamLoginState } from "@/lib/exams/definitions";
import { getOrOpenAttempt } from "@/lib/exams/attempts";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Identifies an exam candidate by name and email and starts a student session
 * for them. Emails that already have an attempt are rejected, so a candidate
 * can only take the exam once.
 */
export async function submitExamLoginAction(
  examId: string,
  _state: ExamLoginState,
  formData: FormData,
): Promise<ExamLoginState> {
  if (!UUID_RE.test(examId)) {
    return { error: "This exam no longer exists." };
  }

  const parsed = examLoginSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();

  const [exam] = await db
    .select({ id: exams.id, status: exams.status })
    .from(exams)
    .where(eq(exams.id, examId))
    .limit(1);

  if (!exam || exam.status !== "live") {
    return { error: "This exam is not open right now." };
  }

  const [account] = await db
    .select({
      id: users.id,
      role: users.role,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (account && account.role !== "student") {
    return { error: "This email can't be used to take exams." };
  }

  if (account?.passwordHash) {
    return {
      error:
        "This email belongs to a student account. Sign in with your password to take the exam.",
    };
  }

  if (account) {
    const [existingAttempt] = await db
      .select({ id: examAttempts.id })
      .from(examAttempts)
      .where(
        and(
          eq(examAttempts.examId, exam.id),
          eq(examAttempts.studentId, account.id),
        ),
      )
      .limit(1);

    if (existingAttempt) {
      return { error: "You have already taken this exam." };
    }
  }

  let studentId = account?.id;
  if (studentId) {
    await db.update(users).set({ name }).where(eq(users.id, studentId));
  } else {
    const [created] = await db
      .insert(users)
      .values({ name, email, role: "student", passwordHash: null })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });

    if (!created) {
      return { error: "Could not sign you in. Please try again." };
    }
    studentId = created.id;
  }

  await createSession(studentId, "student");
  redirect(`/exam/${exam.id}`);
}

/** Creates the attempt (once) and sends the student into the exam runner. */
export async function startExamAction(examId: string) {
  const session = await getSession();
  if (!session?.sub || session.role !== "student") {
    redirect("/signin");
  }
  if (!UUID_RE.test(examId)) {
    // No student dashboard to fall back to; the exam page 404s cleanly.
    redirect(`/exam/${examId}`);
  }

  const [exam] = await db
    .select()
    .from(exams)
    .where(eq(exams.id, examId))
    .limit(1);

  if (!exam || exam.status !== "live") {
    // Renders the "This exam is not open" card on the exam page.
    redirect(`/exam/${examId}`);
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
