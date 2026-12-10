import { loadEnvConfig } from "@next/env";
import { eq } from "drizzle-orm";

loadEnvConfig(process.cwd());

const { db } = await import("../db");
const { examAttempts, exams, questionOptions, questions, users } = await import(
  "../db/schema"
);
const { historyQuestions } = await import("./data/history-exam-questions");

const EXAM_TITLE = "History Test";
const EXAM_SUBJECT = "History";
const EXAM_DESCRIPTION =
  "A 50-question easy-recall history test covering world history and Nigeria/Africa, one point each. Duration: 60 minutes.";
const replace = process.argv.includes("--replace");

function validateBank() {
  const problems: string[] = [];

  if (historyQuestions.length !== 50) {
    problems.push(`Expected 50 questions, found ${historyQuestions.length}.`);
  }

  const prompts = new Set<string>();
  const answerCounts = { A: 0, B: 0, C: 0, D: 0 };

  historyQuestions.forEach((question, index) => {
    const label = `Question ${index + 1}`;

    if (!question.prompt.trim()) {
      problems.push(`${label} has an empty prompt.`);
    }
    if (prompts.has(question.prompt)) {
      problems.push(`${label} duplicates an earlier prompt.`);
    }
    prompts.add(question.prompt);

    if (question.points !== 1) {
      problems.push(`${label} should be worth 1 point.`);
    }
    if (question.options.length !== 4) {
      problems.push(`${label} should have exactly 4 options.`);
    }

    const correct = question.options.filter((option) => option.isCorrect);
    if (correct.length !== 1) {
      problems.push(`${label} has ${correct.length} correct options.`);
    } else {
      const letter = correct[0].label[0] as keyof typeof answerCounts;
      if (letter in answerCounts) answerCounts[letter] += 1;
    }

    const labels = new Set(question.options.map((option) => option.label));
    if (labels.size !== question.options.length) {
      problems.push(`${label} has duplicate option text.`);
    }
  });

  for (const [letter, count] of Object.entries(answerCounts)) {
    if (count < 10 || count > 15) {
      problems.push(
        `Answer "${letter}" appears ${count} times; expected a balanced 10-15.`,
      );
    }
  }

  if (problems.length > 0) {
    throw new Error(`Question bank failed validation:\n- ${problems.join("\n- ")}`);
  }

  return answerCounts;
}

async function main() {
  const answerCounts = validateBank();

  const [admin] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.role, "admin"))
    .limit(1);

  const [existing] = await db
    .select({ id: exams.id })
    .from(exams)
    .where(eq(exams.title, EXAM_TITLE))
    .limit(1);

  if (existing) {
    if (!replace) {
      console.log(
        `An exam titled "${EXAM_TITLE}" already exists (${existing.id}). Nothing was changed. Re-run with --replace to recreate it.`,
      );
      return;
    }

    const [attempt] = await db
      .select({ id: examAttempts.id })
      .from(examAttempts)
      .where(eq(examAttempts.examId, existing.id))
      .limit(1);

    if (attempt) {
      throw new Error(
        `"${EXAM_TITLE}" already has student attempts, so it cannot be replaced. Delete it from the admin dashboard instead.`,
      );
    }

    await db.delete(exams).where(eq(exams.id, existing.id));
    console.log(`Deleted the existing "${EXAM_TITLE}".`);
  }

  const [exam] = await db
    .insert(exams)
    .values({
      title: EXAM_TITLE,
      subject: EXAM_SUBJECT,
      description: EXAM_DESCRIPTION,
      durationMinutes: 60,
      requireCamera: true,
      autoSubmitOnLeave: true,
      graceSeconds: 10,
      status: "live",
      createdBy: admin?.id,
    })
    .returning({ id: exams.id });

  const questionRows = historyQuestions.map((question, index) => ({
    id: crypto.randomUUID(),
    examId: exam.id,
    prompt: question.prompt,
    points: question.points,
    position: index,
  }));

  const optionRows = historyQuestions.flatMap((question, questionIndex) =>
    question.options.map((option, optionIndex) => ({
      questionId: questionRows[questionIndex].id,
      label: option.label,
      isCorrect: option.isCorrect,
      position: optionIndex,
    })),
  );

  await db.batch([
    db.insert(questions).values(questionRows),
    db.insert(questionOptions).values(optionRows),
  ]);

  console.log(`Created "${EXAM_TITLE}" (${exam.id}).`);
  console.log(`  Subject: ${EXAM_SUBJECT}`);
  console.log(`  Duration: 60 minutes`);
  console.log(`  Status: live (camera + auto-submit, 10s grace)`);
  console.log(`  Questions: ${questionRows.length}`);
  console.log(`  Options: ${optionRows.length}`);
  console.log(
    `  Correct answers: A=${answerCounts.A} B=${answerCounts.B} C=${answerCounts.C} D=${answerCounts.D}`,
  );
  console.log(`  Created by: ${admin ? admin.email : "unattributed (no admin found)"}`);
}

await main();
