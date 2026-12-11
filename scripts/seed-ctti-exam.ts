import { loadEnvConfig } from "@next/env";
import { eq } from "drizzle-orm";

loadEnvConfig(process.cwd());

const { db } = await import("../db");
const { examAttempts, exams, questionOptions, questions, users } = await import(
  "../db/schema"
);
const {
  cttiExamQuestions,
  selectedEnglishQuestions,
  selectedMathQuestions,
} = await import("./data/ctti-exam-questions");
const { computerScienceQuestions } = await import(
  "./data/ctti-computer-science-questions"
);

const EXAM_TITLE = "CTTI DISCOUNT EXAM";
const EXAM_SUBJECT = "Math | English | Computer Science";
const EXAM_DESCRIPTION =
  "A 100-question second-year assessment covering 200-level Mathematics, English and Computer Science. Questions 1-30 are Mathematics, questions 31-70 are English and questions 71-100 are Computer Science, one point each.";
const replace = process.argv.includes("--replace");

function validateBank() {
  const problems: string[] = [];

  if (selectedMathQuestions.length !== 30) {
    problems.push(`Expected 30 Mathematics questions, found ${selectedMathQuestions.length}.`);
  }
  if (selectedEnglishQuestions.length !== 40) {
    problems.push(`Expected 40 English questions, found ${selectedEnglishQuestions.length}.`);
  }
  if (computerScienceQuestions.length !== 30) {
    problems.push(`Expected 30 Computer Science questions, found ${computerScienceQuestions.length}.`);
  }
  if (cttiExamQuestions.length !== 100) {
    problems.push(`Expected 100 questions in total, found ${cttiExamQuestions.length}.`);
  }

  const prompts = new Set<string>();

  cttiExamQuestions.forEach((question, index) => {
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
    }

    const labels = new Set(question.options.map((option) => option.label));
    if (labels.size !== question.options.length) {
      problems.push(`${label} has duplicate option text.`);
    }
  });

  if (problems.length > 0) {
    throw new Error(`Question bank failed validation:\n- ${problems.join("\n- ")}`);
  }
}

async function main() {
  validateBank();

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
      durationMinutes: 120,
      requireCamera: true,
      autoSubmitOnLeave: true,
      graceSeconds: 10,
      status: "draft",
      createdBy: admin?.id,
    })
    .returning({ id: exams.id });

  const questionRows = cttiExamQuestions.map((question, index) => ({
    id: crypto.randomUUID(),
    examId: exam.id,
    prompt: question.prompt,
    points: question.points,
    position: index,
  }));

  const optionRows = cttiExamQuestions.flatMap((question, questionIndex) =>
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
  console.log(`  Duration: 120 minutes`);
  console.log(`  Status: draft (camera + auto-submit, 10s grace)`);
  console.log(`  Questions: ${cttiExamQuestions.length}`);
  console.log(`  Options: ${optionRows.length}`);
  console.log(`  Created by: ${admin ? admin.email : "unattributed (no admin found)"}`);
}

await main();
