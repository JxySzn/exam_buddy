/**
 * One-shot script used to swap the live CTTI DISCOUNT EXAM question bank
 * in-place (50 Math / 50 English -> 30 Math / 40 English / 30 CS) while
 * preserving its exam_attempts rows. It verifies the live bank still matches
 * the pre-swap data file before writing, so re-running it after the swap
 * (when the data file describes the new bank) aborts safely. For rollback,
 * use --restore=<backup json> with a file from scripts/data/backups/.
 * Default mode is a dry run; --execute performs the swap.
 */
import { loadEnvConfig } from "@next/env";
import { eq, inArray } from "drizzle-orm";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

loadEnvConfig(process.cwd());

const { db } = await import("../db");
const { attemptAnswers, examAttempts, exams, questionOptions, questions } =
  await import("../db/schema");
const { cttiExamQuestions, englishQuestions, mathQuestions } = await import(
  "./data/ctti-exam-questions"
);
const { computerScienceQuestions } = await import(
  "./data/ctti-computer-science-questions"
);

const EXAM_TITLE = "CTTI DISCOUNT EXAM";
const EXPECTED_EXAM_ID = "e1ef6024-0b7a-46ef-aae6-1e448348f247";
const SELECTION_SEED = 20261211;
const NEW_DESCRIPTION =
  "A 100-question second-year assessment covering 200-level Mathematics, English and Computer Science. Questions 1-30 are Mathematics, questions 31-70 are English and questions 71-100 are Computer Science, one point each.";

type BankQuestion = {
  prompt: string;
  points: number;
  options: { label: string; isCorrect: boolean }[];
};

type LiveOption = {
  id: string;
  label: string;
  isCorrect: boolean;
  position: number;
};

type LiveQuestion = {
  id: string;
  prompt: string;
  points: number;
  position: number;
  options: LiveOption[];
};

/** Small deterministic PRNG so the random reuse selection is reproducible. */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates sample of `take` indices from [0, count), returned in original order. */
function sampleIndices(
  count: number,
  take: number,
  random: () => number,
): number[] {
  const indices = Array.from({ length: count }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, take).sort((a, b) => a - b);
}

function validateBank(
  math: BankQuestion[],
  english: BankQuestion[],
  computerScience: BankQuestion[],
) {
  const combined = [...math, ...english, ...computerScience];
  const problems: string[] = [];

  if (math.length !== 30) problems.push(`Expected 30 Math, found ${math.length}.`);
  if (english.length !== 40) problems.push(`Expected 40 English, found ${english.length}.`);
  if (computerScience.length !== 30)
    problems.push(`Expected 30 Computer Science, found ${computerScience.length}.`);
  if (combined.length !== 100)
    problems.push(`Expected 100 total, found ${combined.length}.`);

  const prompts = new Set<string>();
  combined.forEach((question, index) => {
    const label = `Question ${index + 1}`;
    if (!question.prompt.trim()) problems.push(`${label} has an empty prompt.`);
    if (prompts.has(question.prompt))
      problems.push(`${label} duplicates an earlier prompt.`);
    prompts.add(question.prompt);
    if (question.points !== 1) problems.push(`${label} should be worth 1 point.`);
    if (question.options.length !== 4)
      problems.push(`${label} should have exactly 4 options.`);
    const correct = question.options.filter((option) => option.isCorrect);
    if (correct.length !== 1)
      problems.push(`${label} has ${correct.length} correct options.`);
    const labels = new Set(question.options.map((option) => option.label));
    if (labels.size !== question.options.length)
      problems.push(`${label} has duplicate option text.`);
  });

  if (problems.length > 0) {
    throw new Error(`New question bank failed validation:\n- ${problems.join("\n- ")}`);
  }
  return combined;
}

function normalizeBank(bank: BankQuestion[]): BankQuestion[] {
  return bank.map((question) => ({
    prompt: question.prompt,
    points: question.points,
    options: question.options.map((option) => ({
      label: option.label,
      isCorrect: option.isCorrect,
    })),
  }));
}

async function loadExam() {
  const [exam] = await db
    .select()
    .from(exams)
    .where(eq(exams.title, EXAM_TITLE))
    .limit(1);
  if (!exam) throw new Error(`No exam titled "${EXAM_TITLE}" found. Aborting.`);
  if (exam.id !== EXPECTED_EXAM_ID) {
    throw new Error(
      `Exam "${EXAM_TITLE}" has unexpected id ${exam.id} (expected ${EXPECTED_EXAM_ID}). Aborting.`,
    );
  }
  return exam;
}

async function loadLiveBank(examId: string): Promise<LiveQuestion[]> {
  const questionRows = await db
    .select()
    .from(questions)
    .where(eq(questions.examId, examId))
    .orderBy(questions.position);
  if (questionRows.length === 0) return [];

  const optionRows = await db
    .select()
    .from(questionOptions)
    .where(
      inArray(
        questionOptions.questionId,
        questionRows.map((row) => row.id),
      ),
    )
    .orderBy(questionOptions.position);

  const optionsByQuestion = new Map<string, LiveOption[]>();
  for (const option of optionRows) {
    const list = optionsByQuestion.get(option.questionId) ?? [];
    list.push({
      id: option.id,
      label: option.label,
      isCorrect: option.isCorrect,
      position: option.position,
    });
    optionsByQuestion.set(option.questionId, list);
  }

  return questionRows.map((row) => ({
    id: row.id,
    prompt: row.prompt,
    points: row.points,
    position: row.position,
    options: (optionsByQuestion.get(row.id) ?? []).sort(
      (a, b) => a.position - b.position,
    ),
  }));
}

async function preflight(examId: string) {
  const attemptRows = await db
    .select({
      id: examAttempts.id,
      status: examAttempts.status,
      score: examAttempts.score,
      startedAt: examAttempts.startedAt,
      submittedAt: examAttempts.submittedAt,
    })
    .from(examAttempts)
    .where(eq(examAttempts.examId, examId));

  const answerRows = await db
    .select({ id: attemptAnswers.id })
    .from(attemptAnswers)
    .innerJoin(questions, eq(attemptAnswers.questionId, questions.id))
    .where(eq(questions.examId, examId));

  return {
    attempts: attemptRows,
    inProgressCount: attemptRows.filter((a) => a.status === "in_progress").length,
    linkedAnswersCount: answerRows.length,
  };
}

async function writeBackup(
  exam: typeof exams.$inferSelect,
  bank: LiveQuestion[],
  attempts: Awaited<ReturnType<typeof preflight>>["attempts"],
) {
  const dir = path.join(process.cwd(), "scripts/data/backups");
  await mkdir(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(dir, `ctti-discount-exam-backup-${stamp}.json`);
  const payload = {
    exportedAt: new Date().toISOString(),
    exam,
    questions: bank,
    attempts: attempts.map((attempt) => ({
      ...attempt,
      startedAt: attempt.startedAt.toISOString(),
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
    })),
  };
  await writeFile(file, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  return file;
}

function buildNewBank() {
  const random = mulberry32(SELECTION_SEED);
  const mathIdx = sampleIndices(mathQuestions.length, 30, random);
  const englishIdx = sampleIndices(englishQuestions.length, 40, random);
  const math = mathIdx.map((i) => mathQuestions[i]);
  const english = englishIdx.map((i) => englishQuestions[i]);
  const computerScience = [...computerScienceQuestions];
  const combined = validateBank(math, english, computerScience);
  return { mathIdx, englishIdx, math, english, computerScience, combined };
}

function describeSelection(name: string, sourceLength: number, picked: number[]) {
  const pickedSet = new Set(picked);
  const dropped = Array.from({ length: sourceLength }, (_, i) => i).filter(
    (i) => !pickedSet.has(i),
  );
  return {
    picked: picked.map((i) => i + 1),
    dropped: dropped.map((i) => i + 1),
    name,
  };
}

async function verifyLiveMatchesFileBank(liveBank: LiveQuestion[]) {
  const liveNormalized = normalizeBank(
    liveBank.map((q) => ({
      prompt: q.prompt,
      points: q.points,
      options: q.options.map((o) => ({ label: o.label, isCorrect: o.isCorrect })),
    })),
  );
  const fileNormalized = normalizeBank(cttiExamQuestions);
  if (JSON.stringify(liveNormalized) !== JSON.stringify(fileNormalized)) {
    const mismatchIndex = liveNormalized.findIndex(
      (q, i) => JSON.stringify(q) !== JSON.stringify(fileNormalized[i]),
    );
    throw new Error(
      `Live DB question bank no longer matches scripts/data/ctti-exam-questions.ts` +
        (mismatchIndex >= 0
          ? ` (first mismatch at position ${mismatchIndex}: "${liveNormalized[mismatchIndex]?.prompt.slice(0, 80)}")`
          : ` (lengths: DB ${liveNormalized.length}, file ${fileNormalized.length})`) +
        `. Aborting so we never sample from a stale source.`,
    );
  }
}

async function printDryRun() {
  const exam = await loadExam();
  const liveBank = await loadLiveBank(exam.id);
  await verifyLiveMatchesFileBank(liveBank);
  const checks = await preflight(exam.id);
  const selection = buildNewBank();

  console.log(`Exam: "${exam.title}" (${exam.id}) status=${exam.status}`);
  console.log(`Live bank matches data file: yes (${liveBank.length} questions)`);
  console.log(
    `Attempts: ${checks.attempts.length} total, ${checks.inProgressCount} in_progress, ${checks.linkedAnswersCount} linked answers`,
  );
  for (const section of [
    describeSelection("Math", mathQuestions.length, selection.mathIdx),
    describeSelection("English", englishQuestions.length, selection.englishIdx),
  ]) {
    console.log(`${section.name} kept (original numbering): ${section.picked.join(", ")}`);
    console.log(`${section.name} dropped: ${section.dropped.join(", ")}`);
  }
  console.log("Computer Science questions to add (correct answer marked *):");
  selection.computerScience.forEach((question, i) => {
    const correct = question.options.find((o) => o.isCorrect);
    console.log(`  CS${i + 1}. ${question.prompt} -> *${correct?.label}`);
  });
  console.log("DRY RUN ONLY - nothing was written. Re-run with --execute to swap.");
}

async function executeSwap() {
  const exam = await loadExam();
  const liveBank = await loadLiveBank(exam.id);
  await verifyLiveMatchesFileBank(liveBank);
  const checks = await preflight(exam.id);

  if (checks.inProgressCount > 0) {
    throw new Error(
      `Aborting: ${checks.inProgressCount} attempt(s) are currently in progress.`,
    );
  }
  if (checks.linkedAnswersCount > 0) {
    throw new Error(
      `Aborting: ${checks.linkedAnswersCount} stored answer(s) are linked to this exam's questions and would be cascade-deleted.`,
    );
  }

  const selection = buildNewBank();
  const backupFile = await writeBackup(exam, liveBank, checks.attempts);
  console.log(`Backup written: ${backupFile}`);
  console.log(
    `Swapping ${liveBank.length} questions for ${selection.combined.length} (30 Math / 40 English / 30 CS)...`,
  );

  const questionRows = selection.combined.map((question, index) => ({
    id: crypto.randomUUID(),
    examId: exam.id,
    prompt: question.prompt,
    points: question.points,
    position: index,
  }));
  const optionRows = selection.combined.flatMap((question, questionIndex) =>
    question.options.map((option, optionIndex) => ({
      questionId: questionRows[questionIndex].id,
      label: option.label,
      isCorrect: option.isCorrect,
      position: optionIndex,
    })),
  );

  await db.batch([
    db.update(exams).set({ description: NEW_DESCRIPTION }).where(eq(exams.id, exam.id)),
    db.delete(questions).where(eq(questions.examId, exam.id)),
    db.insert(questions).values(questionRows),
    db.insert(questionOptions).values(optionRows),
  ]);

  const after = await loadLiveBank(exam.id);
  const afterChecks = await preflight(exam.id);
  const afterNormalized = normalizeBank(
    after.map((q) => ({
      prompt: q.prompt,
      points: q.points,
      options: q.options.map((o) => ({ label: o.label, isCorrect: o.isCorrect })),
    })),
  );
  if (JSON.stringify(afterNormalized) !== JSON.stringify(normalizeBank(selection.combined))) {
    throw new Error("Post-swap verification FAILED: live bank does not match the intended bank. Restore from backup.");
  }
  if (afterChecks.attempts.length !== checks.attempts.length) {
    throw new Error("Post-swap verification FAILED: attempt count changed. Restore from backup.");
  }
  console.log(
    `Swap complete and verified: ${after.length} questions, ${after.reduce((n, q) => n + q.options.length, 0)} options, ${afterChecks.attempts.length} attempts preserved.`,
  );
  console.log(`Backup for rollback: ${backupFile}`);
}

async function restoreFromBackup(backupPath: string) {
  const raw = await readFile(path.resolve(process.cwd(), backupPath), "utf8");
  const backup = JSON.parse(raw) as {
    exam: typeof exams.$inferSelect;
    questions: LiveQuestion[];
  };
  if (backup.exam.id !== EXPECTED_EXAM_ID) {
    throw new Error(`Backup exam id ${backup.exam.id} does not match expected ${EXPECTED_EXAM_ID}. Aborting.`);
  }
  const exam = backup.exam;
  await db.batch([
    db
      .update(exams)
      .set({
        title: exam.title,
        subject: exam.subject,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        requireCamera: exam.requireCamera,
        autoSubmitOnLeave: exam.autoSubmitOnLeave,
        graceSeconds: exam.graceSeconds,
        requireGazeCheck: exam.requireGazeCheck,
        lookAwayGraceSeconds: exam.lookAwayGraceSeconds,
        status: exam.status,
      })
      .where(eq(exams.id, exam.id)),
    db.delete(questions).where(eq(questions.examId, exam.id)),
    db.insert(questions).values(
      backup.questions.map((q) => ({
        id: q.id,
        examId: exam.id,
        prompt: q.prompt,
        points: q.points,
        position: q.position,
      })),
    ),
    db.insert(questionOptions).values(
      backup.questions.flatMap((q) =>
        q.options.map((o) => ({
          id: o.id,
          questionId: q.id,
          label: o.label,
          isCorrect: o.isCorrect,
          position: o.position,
        })),
      ),
    ),
  ]);
  console.log(`Restored "${exam.title}" from ${backupPath}.`);
}

async function main() {
  const args = process.argv.slice(2);
  const restoreArg = args.find((arg) => arg.startsWith("--restore="));

  if (restoreArg) {
    await restoreFromBackup(restoreArg.slice("--restore=".length));
  } else if (args.includes("--execute")) {
    await executeSwap();
  } else if (args.includes("--backup-only")) {
    const exam = await loadExam();
    const liveBank = await loadLiveBank(exam.id);
    const checks = await preflight(exam.id);
    const file = await writeBackup(exam, liveBank, checks.attempts);
    console.log(`Backup written: ${file}`);
    console.log(
      `Exam "${exam.title}", ${liveBank.length} questions, ${checks.attempts.length} attempts, ${checks.linkedAnswersCount} linked answers.`,
    );
  } else {
    await printDryRun();
  }
}

await main();
