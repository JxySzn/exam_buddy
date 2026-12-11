"use server";

import { and, count, eq, inArray, sql, sum } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Resend } from "resend";
import { z } from "zod";

import { db } from "@/db";
import {
  examAttempts,
  examInvites,
  exams,
  questionOptions,
  questions,
  users,
} from "@/db/schema";
import { getAppOrigin } from "@/lib/app-url";
import { requireAdmin } from "@/lib/auth/dal";
import { getSession } from "@/lib/auth/session";
import {
  examBasicsSchema,
  examInviteInputSchema,
  questionsInputSchema,
  type CreateExamState,
  type QuestionInput,
} from "@/lib/exams/definitions";
import { renderExamInviteEmail } from "@/lib/exams/invite-email";
import { MAX_MESSAGES_PER_SEND } from "@/lib/exams/limits";
import { loadExamQuestionDrafts } from "@/lib/exams/queries";

type ActionResult = { ok: true } | { ok: false; error: string };

type BulkDeleteResult =
  | { ok: true; deleted: number }
  | { ok: false; error: string };

type SendInvitesResult =
  | { ok: true; sent: number; failed: number; recipients: number }
  | { ok: false; error: string };

const RESEND_BATCH_SIZE = 100;
const examIdSchema = z.uuid();

function flattenFieldErrors(error: {
  flatten: () => { fieldErrors: Record<string, string[] | undefined> };
}) {
  const fieldErrors = error.flatten().fieldErrors;
  const clean: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(fieldErrors)) {
    if (value && value.length > 0) clean[key] = value;
  }
  return clean;
}

function parseExamForm(formData: FormData):
  | {
      ok: true;
      basics: ReturnType<typeof examBasicsSchema.parse>;
      questions: QuestionInput[];
      requireCamera: boolean;
      autoSubmitOnLeave: boolean;
      requireGazeCheck: boolean;
    }
  | { ok: false; state: CreateExamState } {
  const basics = examBasicsSchema.safeParse({
    title: formData.get("title"),
    subject: formData.get("subject"),
    description: formData.get("description") || undefined,
    durationMinutes: formData.get("durationMinutes"),
    graceSeconds: formData.get("graceSeconds"),
    lookAwayGraceSeconds: formData.get("lookAwayGraceSeconds"),
    status: formData.get("status"),
  });

  if (!basics.success) {
    return { ok: false, state: { fieldErrors: flattenFieldErrors(basics.error) } };
  }

  let parsedQuestions: unknown;
  try {
    parsedQuestions = JSON.parse(String(formData.get("questions") ?? "[]"));
  } catch {
    return {
      ok: false,
      state: { error: "The questions could not be read. Please try again." },
    };
  }

  const questionsResult = questionsInputSchema.safeParse(parsedQuestions);
  if (!questionsResult.success) {
    return {
      ok: false,
      state: {
        error:
          questionsResult.error.issues[0]?.message ??
          "One or more questions are invalid.",
      },
    };
  }

  return {
    ok: true,
    basics: basics.data,
    questions: questionsResult.data,
    requireCamera: formData.get("requireCamera") === "on",
    autoSubmitOnLeave: formData.get("autoSubmitOnLeave") === "on",
    requireGazeCheck: formData.get("requireGazeCheck") === "on",
  };
}

function sameQuestions(a: QuestionInput[], b: QuestionInput[]) {
  return JSON.stringify(normalizeQuestions(a)) === JSON.stringify(normalizeQuestions(b));
}

function normalizeQuestions(list: QuestionInput[]) {
  return list.map((question) => ({
    prompt: question.prompt,
    points: question.points,
    options: question.options.map((option) => ({
      label: option.label,
      isCorrect: option.isCorrect,
    })),
  }));
}

export async function createExamAction(
  _state: CreateExamState,
  formData: FormData,
): Promise<CreateExamState> {
  const session = await getSession();
  if (!session?.sub || session.role !== "admin") {
    return { error: "You must be signed in as an admin to create an exam." };
  }

  const parsed = parseExamForm(formData);
  if (!parsed.ok) return parsed.state;

  const {
    title,
    subject,
    description,
    durationMinutes,
    graceSeconds,
    lookAwayGraceSeconds,
    status,
  } = parsed.basics;

  try {
    const [exam] = await db
      .insert(exams)
      .values({
        title,
        subject,
        description: description ?? null,
        durationMinutes,
        graceSeconds,
        lookAwayGraceSeconds,
        requireCamera: parsed.requireCamera,
        autoSubmitOnLeave: parsed.autoSubmitOnLeave,
        requireGazeCheck: parsed.requireGazeCheck,
        status,
        createdBy: session.sub,
      })
      .returning({ id: exams.id });

    for (const [index, question] of parsed.questions.entries()) {
      const [saved] = await db
        .insert(questions)
        .values({
          examId: exam.id,
          prompt: question.prompt,
          points: question.points,
          position: index,
        })
        .returning({ id: questions.id });

      await db.insert(questionOptions).values(
        question.options.map((option, optionIndex) => ({
          questionId: saved.id,
          label: option.label,
          isCorrect: option.isCorrect,
          position: optionIndex,
        })),
      );
    }
  } catch {
    return { error: "Could not save the exam. Please try again." };
  }

  revalidatePath("/admin_dashboard/exams");
  redirect("/admin_dashboard/exams");
}

export async function updateExamAction(
  examId: string,
  _state: CreateExamState,
  formData: FormData,
): Promise<CreateExamState> {
  await requireAdmin();

  if (!examIdSchema.safeParse(examId).success) {
    return { error: "This exam no longer exists." };
  }

  const parsed = parseExamForm(formData);
  if (!parsed.ok) return parsed.state;

  const [existing] = await db
    .select({ id: exams.id })
    .from(exams)
    .where(eq(exams.id, examId))
    .limit(1);

  if (!existing) {
    return { error: "This exam no longer exists." };
  }

  const [attempt] = await db
    .select({ id: examAttempts.id })
    .from(examAttempts)
    .where(eq(examAttempts.examId, examId))
    .limit(1);

  const {
    title,
    subject,
    description,
    durationMinutes,
    graceSeconds,
    lookAwayGraceSeconds,
    status,
  } = parsed.basics;

  const examUpdate = db
    .update(exams)
    .set({
      title,
      subject,
      description: description ?? null,
      durationMinutes,
      graceSeconds,
      lookAwayGraceSeconds,
      requireCamera: parsed.requireCamera,
      autoSubmitOnLeave: parsed.autoSubmitOnLeave,
      requireGazeCheck: parsed.requireGazeCheck,
      status,
    })
    .where(eq(exams.id, examId));

  try {
    if (!attempt) {
      const questionRows = parsed.questions.map((question, index) => ({
        id: globalThis.crypto.randomUUID(),
        examId,
        prompt: question.prompt,
        points: question.points,
        position: index,
      }));

      const optionRows = parsed.questions.flatMap((question, questionIndex) =>
        question.options.map((option, optionIndex) => ({
          questionId: questionRows[questionIndex].id,
          label: option.label,
          isCorrect: option.isCorrect,
          position: optionIndex,
        })),
      );

      await db.batch([
        examUpdate,
        db.delete(questions).where(eq(questions.examId, examId)),
        db.insert(questions).values(questionRows),
        db.insert(questionOptions).values(optionRows),
      ]);
    } else {
      const current = await loadExamQuestionDrafts(examId);
      if (!sameQuestions(current, parsed.questions)) {
        return {
          error:
            "Students have already started this exam, so its questions can't be changed. You can still update the details and proctoring settings.",
        };
      }
      await examUpdate;
    }
  } catch (error) {
    console.error(`updateExamAction: failed to save exam ${examId}`, error);
    return { error: "Could not save the exam. Please try again." };
  }

  revalidatePath("/admin_dashboard/exams");
  revalidatePath(`/admin_dashboard/exams/${examId}/edit`);
  redirect("/admin_dashboard/exams");
}

export async function deleteExamAction(examId: string): Promise<ActionResult> {
  await requireAdmin();

  if (!examIdSchema.safeParse(examId).success) {
    return { ok: false, error: "This exam no longer exists." };
  }

  const [target] = await db
    .select({ id: exams.id })
    .from(exams)
    .where(eq(exams.id, examId))
    .limit(1);

  if (!target) {
    return { ok: false, error: "This exam no longer exists." };
  }

  await db.delete(exams).where(eq(exams.id, examId));

  revalidatePath("/admin_dashboard/exams");
  return { ok: true };
}

export async function deleteExamsAction(
  examIds: string[],
): Promise<BulkDeleteResult> {
  await requireAdmin();

  const ids = Array.from(
    new Set(examIds.filter((id) => examIdSchema.safeParse(id).success)),
  );

  if (ids.length === 0) {
    return { ok: false, error: "No exams selected." };
  }

  const targets = await db
    .select({ id: exams.id })
    .from(exams)
    .where(inArray(exams.id, ids));

  if (targets.length === 0) {
    return { ok: false, error: "These exams no longer exist." };
  }

  await db.delete(exams).where(
    inArray(
      exams.id,
      targets.map((target) => target.id),
    ),
  );

  revalidatePath("/admin_dashboard/exams");
  return { ok: true, deleted: targets.length };
}

export async function sendExamInvitesAction(input: {
  examIds: string[];
  emails: string[];
  message?: string;
}): Promise<SendInvitesResult> {
  await requireAdmin();

  const parsed = examInviteInputSchema.safeParse({
    examIds: input.examIds,
    emails: input.emails,
    message: input.message || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  const examIds = Array.from(new Set(parsed.data.examIds));
  const emails = Array.from(
    new Set(parsed.data.emails.map((email) => email.trim().toLowerCase())),
  );
  const message = parsed.data.message?.trim() || undefined;

  if (examIds.length * emails.length > MAX_MESSAGES_PER_SEND) {
    return {
      ok: false,
      error: `That is ${examIds.length * emails.length} emails. Send at most ${MAX_MESSAGES_PER_SEND} at a time (exams × recipients).`,
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY is not configured on the server." };
  }

  const examRows = await db
    .select()
    .from(exams)
    .where(inArray(exams.id, examIds));

  if (examRows.length !== examIds.length) {
    return { ok: false, error: "Some of the selected exams no longer exist." };
  }

  const questionTotals = await db
    .select({
      examId: questions.examId,
      total: count(),
      points: sum(questions.points),
    })
    .from(questions)
    .where(inArray(questions.examId, examIds))
    .groupBy(questions.examId);

  const totalsByExam = new Map(
    questionTotals.map((row) => [
      row.examId,
      { questionCount: Number(row.total), totalPoints: Number(row.points ?? 0) },
    ]),
  );

  const studentRows = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(
      and(
        eq(users.role, "student"),
        inArray(sql`lower(${users.email})`, emails),
      ),
    );

  const studentIdByEmail = new Map(
    studentRows.map((row) => [row.email.toLowerCase(), row.id]),
  );

  const origin = await getAppOrigin();

  // Refuse to email students a localhost link from a production deploy:
  // without APP_URL the origin falls back to the sending request's host,
  // which here would stamp a dead http://localhost:3000/... link into
  // every invite (and sending email can't be taken back).
  if (process.env.NODE_ENV === "production") {
    let hostname: string | null = null;
    try {
      hostname = new URL(origin).hostname;
    } catch {
      hostname = null;
    }

    if (
      !hostname ||
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "[::1]"
    ) {
      return {
        ok: false,
        error:
          "APP_URL is not configured on the server. Set it to your live site URL (e.g. https://your-domain.com) so invite emails link to the real exam.",
      };
    }
  }

  const resend = new Resend(apiKey);
  const from = process.env.RESEND_FROM_EMAIL || "support@exambuddy.app";

  type Pending = { examId: string; email: string; payload: Parameters<typeof resend.batch.send>[0][number] };
  const pending: Pending[] = [];

  for (const exam of examRows) {
    const totals = totalsByExam.get(exam.id) ?? { questionCount: 0, totalPoints: 0 };
    const examUrl = `${origin}/exam/${exam.id}`;
    const { html, text } = renderExamInviteEmail({
      title: exam.title,
      subject: exam.subject,
      description: exam.description,
      durationMinutes: exam.durationMinutes,
      questionCount: totals.questionCount,
      requireCamera: exam.requireCamera,
      autoSubmitOnLeave: exam.autoSubmitOnLeave,
      graceSeconds: exam.graceSeconds,
      requireGazeCheck: exam.requireGazeCheck,
      lookAwayGraceSeconds: exam.lookAwayGraceSeconds,
      examUrl,
      message,
    });

    for (const email of emails) {
      pending.push({
        examId: exam.id,
        email,
        payload: {
          from,
          to: email,
          subject: `You're invited: ${exam.title}`,
          html,
          text,
        },
      });
    }
  }

  let sent = 0;
  const sentPairs: Pending[] = [];
  const failures: string[] = [];

  for (let start = 0; start < pending.length; start += RESEND_BATCH_SIZE) {
    const chunk = pending.slice(start, start + RESEND_BATCH_SIZE);
    try {
      const { error } = await resend.batch.send(chunk.map((item) => item.payload));
      if (!error) {
        sent += chunk.length;
        sentPairs.push(...chunk);
      } else {
        failures.push(error.message || "Resend rejected the batch.");
      }
    } catch (error) {
      failures.push(
        error instanceof Error
          ? error.message
          : "Resend could not be reached. Check your connection and try again.",
      );
      // Counted as failed below; keep sending the remaining batches.
    }
  }

  if (failures.length > 0) {
    console.error(
      `sendExamInvitesAction: ${pending.length - sent} of ${pending.length} emails failed. ${failures[0]}`,
    );
  }

  if (sentPairs.length > 0) {
    const now = new Date();
    await db
      .insert(examInvites)
      .values(
        sentPairs.map((item) => ({
          examId: item.examId,
          email: item.email,
          studentId: studentIdByEmail.get(item.email) ?? null,
          sentAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: [examInvites.examId, examInvites.email],
        set: {
          sentAt: now,
          studentId: sql`excluded.student_id`,
        },
      });
  }

  revalidatePath("/admin_dashboard/exams");

  if (sent === 0) {
    return {
      ok: false,
      error: failures[0]
        ? `Resend rejected the send: ${failures[0]}`
        : "No emails could be sent. Check your Resend setup and try again.",
    };
  }

  return {
    ok: true,
    sent,
    failed: pending.length - sent,
    recipients: emails.length,
  };
}
