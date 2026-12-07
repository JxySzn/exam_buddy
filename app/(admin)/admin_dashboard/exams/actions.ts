"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { exams, questionOptions, questions } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import {
  examBasicsSchema,
  questionsInputSchema,
  type CreateExamState,
} from "@/lib/exams/definitions";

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

export async function createExamAction(
  _state: CreateExamState,
  formData: FormData,
): Promise<CreateExamState> {
  const session = await getSession();
  if (!session?.sub || session.role !== "admin") {
    return { error: "You must be signed in as an admin to create an exam." };
  }

  const basics = examBasicsSchema.safeParse({
    title: formData.get("title"),
    subject: formData.get("subject"),
    description: formData.get("description") || undefined,
    durationMinutes: formData.get("durationMinutes"),
    graceSeconds: formData.get("graceSeconds"),
    status: formData.get("status"),
  });

  if (!basics.success) {
    return { fieldErrors: flattenFieldErrors(basics.error) };
  }

  let parsedQuestions: unknown;
  try {
    parsedQuestions = JSON.parse(String(formData.get("questions") ?? "[]"));
  } catch {
    return { error: "The questions could not be read. Please try again." };
  }

  const questionsResult = questionsInputSchema.safeParse(parsedQuestions);
  if (!questionsResult.success) {
    return {
      error:
        questionsResult.error.issues[0]?.message ??
        "One or more questions are invalid.",
    };
  }

  const requireCamera = formData.get("requireCamera") === "on";
  const autoSubmitOnLeave = formData.get("autoSubmitOnLeave") === "on";
  const { title, subject, description, durationMinutes, graceSeconds, status } =
    basics.data;

  try {
    const [exam] = await db
      .insert(exams)
      .values({
        title,
        subject,
        description: description ?? null,
        durationMinutes,
        graceSeconds,
        requireCamera,
        autoSubmitOnLeave,
        status,
        createdBy: session.sub,
      })
      .returning({ id: exams.id });

    for (const [index, question] of questionsResult.data.entries()) {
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
  revalidatePath("/student_dashboard");
  redirect("/admin_dashboard/exams");
}
