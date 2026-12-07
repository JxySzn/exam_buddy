import { asc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { questionOptions, questions } from "@/db/schema";
import type { QuestionInput } from "./definitions";

export async function loadExamQuestionDrafts(
  examId: string,
): Promise<QuestionInput[]> {
  const questionRows = await db
    .select({
      id: questions.id,
      prompt: questions.prompt,
      points: questions.points,
    })
    .from(questions)
    .where(eq(questions.examId, examId))
    .orderBy(asc(questions.position));

  if (questionRows.length === 0) return [];

  const optionRows = await db
    .select({
      questionId: questionOptions.questionId,
      label: questionOptions.label,
      isCorrect: questionOptions.isCorrect,
    })
    .from(questionOptions)
    .where(
      inArray(
        questionOptions.questionId,
        questionRows.map((question) => question.id),
      ),
    )
    .orderBy(asc(questionOptions.position));

  return questionRows.map((question) => ({
    prompt: question.prompt,
    points: question.points,
    options: optionRows
      .filter((option) => option.questionId === question.id)
      .map((option) => ({ label: option.label, isCorrect: option.isCorrect })),
  }));
}
