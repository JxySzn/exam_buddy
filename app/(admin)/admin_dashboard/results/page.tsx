import type { Metadata } from "next";
import { Suspense } from "react";
import { format } from "date-fns";
import { asc, desc, eq, sum } from "drizzle-orm";

import { db } from "@/db";
import { examAttempts, exams, questions, users } from "@/db/schema";
import { Skeleton } from "@/components/ui/skeleton";

import {
  ResultsTable,
  type AdminResultRow,
  type ResultExamOption,
} from "./results-table";

export const metadata: Metadata = {
  title: "Results — exam_buddy admin",
  description: "See how students scored across your exams.",
};

async function ResultsDashboard() {
  const attemptRows = await db
    .select({
      id: examAttempts.id,
      studentName: users.name,
      studentEmail: users.email,
      examId: exams.id,
      examTitle: exams.title,
      score: examAttempts.score,
      startedAt: examAttempts.startedAt,
      submittedAt: examAttempts.submittedAt,
    })
    .from(examAttempts)
    .innerJoin(users, eq(users.id, examAttempts.studentId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(eq(examAttempts.status, "submitted"))
    .orderBy(desc(examAttempts.submittedAt));

  const examRows = await db
    .select({ id: exams.id, title: exams.title })
    .from(exams)
    .orderBy(asc(exams.title));

  const questionTotals = await db
    .select({ examId: questions.examId, points: sum(questions.points) })
    .from(questions)
    .groupBy(questions.examId);

  const pointsByExam = new Map(
    questionTotals.map((row) => [row.examId, Number(row.points ?? 0)]),
  );

  const rows: AdminResultRow[] = attemptRows.map((attempt) => {
    const submittedAt = attempt.submittedAt ?? attempt.startedAt;
    const totalPoints = pointsByExam.get(attempt.examId) ?? 0;
    const score = attempt.score ?? 0;

    return {
      id: attempt.id,
      studentName: attempt.studentName,
      studentEmail: attempt.studentEmail,
      examId: attempt.examId,
      examTitle: attempt.examTitle,
      submittedAt: submittedAt.toISOString(),
      dateLabel: format(submittedAt, "MMM d, yyyy"),
      score,
      totalPoints,
      percent:
        totalPoints > 0 ? Math.round((score / totalPoints) * 100) : null,
    };
  });

  const examOptions: ResultExamOption[] = examRows;

  return <ResultsTable rows={rows} exams={examOptions} />;
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-10 w-full max-w-xs rounded-lg" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export default function AdminResultsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Results</h1>
        <p className="text-muted-foreground text-sm">
          Pick an exam and see how each student scored.
        </p>
      </div>

      <Suspense fallback={<ResultsSkeleton />}>
        <ResultsDashboard />
      </Suspense>
    </div>
  );
}
