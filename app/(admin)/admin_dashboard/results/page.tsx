import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { format } from "date-fns";
import { asc, desc, eq, sum } from "drizzle-orm";
import { ClipboardCheck, GraduationCap, Target, Trophy } from "lucide-react";

import { db } from "@/db";
import { examAttempts, exams, questions, users } from "@/db/schema";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import {
  ScoreDistributionChart,
  SubmissionsPerMonthChart,
} from "./results-charts";
import {
  ResultsTable,
  type AdminResultRow,
  type ResultExamOption,
} from "./results-table";

export const metadata: Metadata = {
  title: "Results — exam_buddy admin",
  description: "See how students scored across your exams.",
};

const SCORE_BUCKETS = ["0-19", "20-39", "40-59", "60-79", "80-100"];

function buildSubmissionSeries(dates: Date[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: format(date, "MMM"),
      submissions: 0,
    };
  });

  const buckets = new Map(months.map((entry) => [entry.key, entry]));

  for (const date of dates) {
    const bucket = buckets.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.submissions += 1;
  }

  return months.map(({ month, submissions }) => ({ month, submissions }));
}

async function ResultsDashboard() {
  // Defer to request time so prerendering ships the Suspense fallback
  // instead of hitting the database while generating the static shell.
  await connection();

  const attemptRows = await db
    .select({
      id: examAttempts.id,
      studentId: examAttempts.studentId,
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

  const examsWithResults = new Set(rows.map((row) => row.examId)).size;
  const studentsScored = new Set(
    attemptRows.map((attempt) => attempt.studentId),
  ).size;

  const scoredRows = rows.filter((row) => row.percent !== null);
  const averagePercent =
    scoredRows.length > 0
      ? Math.round(
          scoredRows.reduce((sum, row) => sum + (row.percent ?? 0), 0) /
            scoredRows.length,
        )
      : null;
  const highestRow = scoredRows.reduce<AdminResultRow | null>(
    (best, row) =>
      best === null || (row.percent ?? 0) > (best.percent ?? 0) ? row : best,
    null,
  );

  const scoreCounts = SCORE_BUCKETS.map(() => 0);
  for (const row of scoredRows) {
    const index = Math.min(
      SCORE_BUCKETS.length - 1,
      Math.floor((row.percent ?? 0) / 20),
    );
    scoreCounts[index] += 1;
  }
  const scoreDistribution = SCORE_BUCKETS.map((range, index) => ({
    range,
    attempts: scoreCounts[index],
  }));

  const submissionsPerMonth = buildSubmissionSeries(
    rows.map((row) => new Date(row.submittedAt)),
  );

  const stats = [
    {
      label: "Total results",
      value: String(rows.length),
      delta: `Across ${examsWithResults} exam${examsWithResults === 1 ? "" : "s"}`,
      icon: ClipboardCheck,
      iconClassName: "bg-success/10 text-success",
    },
    {
      label: "Average score",
      value: averagePercent === null ? "—" : `${averagePercent}%`,
      delta: "Mean across submitted attempts",
      icon: Target,
      iconClassName: "bg-brand/10 text-brand",
    },
    {
      label: "Highest score",
      value: highestRow?.percent != null ? `${highestRow.percent}%` : "—",
      delta: highestRow
        ? `${highestRow.score}/${highestRow.totalPoints} · ${highestRow.studentName}`
        : "No submissions yet",
      icon: Trophy,
      iconClassName: "bg-warning/10 text-warning",
    },
    {
      label: "Students scored",
      value: String(studentsScored),
      delta: "Unique students",
      icon: GraduationCap,
      iconClassName: "bg-info/10 text-info",
    },
  ];

  return (
    <>
      <section
        aria-label="Result metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} size="sm">
              <CardHeader>
                <CardDescription>{stat.label}</CardDescription>
                <CardAction>
                  <span
                    className={`flex size-8 items-center justify-center rounded-md ${stat.iconClassName}`}
                  >
                    <Icon className="size-4" />
                  </span>
                </CardAction>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tracking-tight">
                  {stat.value}
                </p>
                <p className="text-muted-foreground mt-1 truncate text-xs">
                  {stat.delta}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section aria-label="Result charts" className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Submissions per month</CardTitle>
            <CardDescription>Submitted over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <SubmissionsPerMonthChart data={submissionsPerMonth} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Score distribution</CardTitle>
            <CardDescription>Submitted attempts, % of points</CardDescription>
          </CardHeader>
          <CardContent>
            <ScoreDistributionChart data={scoreDistribution} />
          </CardContent>
        </Card>
      </section>

      <ResultsTable rows={rows} exams={examOptions} />
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((n) => (
          <Skeleton key={n} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-10 w-full max-w-xs rounded-lg" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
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
