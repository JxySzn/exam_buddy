import { Suspense } from "react";
import Link from "next/link";
import { asc, count, desc, eq, sum } from "drizzle-orm";
import {
  CalendarClock,
  CircleCheck,
  FileQuestion,
  Plus,
  TrendingUp,
} from "lucide-react";

import { db } from "@/db";
import { examAttempts, exams, questions, users } from "@/db/schema";
import { getAppOrigin } from "@/lib/app-url";
import { Button } from "@/components/ui/button";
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
  AttemptOutcomeChart,
  ExamsPerMonthChart,
  ScoreDistributionChart,
} from "./exams-charts";
import { ExamsTable, type AdminExamRow } from "./exams-table";

const SCORE_BUCKETS = ["0-19", "20-39", "40-59", "60-79", "80-100"];

function buildExamSeries(dates: Date[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
      exams: 0,
    };
  });

  const buckets = new Map(months.map((entry) => [entry.key, entry]));

  for (const date of dates) {
    const bucket = buckets.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.exams += 1;
  }

  return months.map(({ month, exams: count }) => ({ month, exams: count }));
}

function proctoringSummary(exam: {
  requireCamera: boolean;
  autoSubmitOnLeave: boolean;
  graceSeconds: number;
}) {
  const parts: string[] = [];
  if (exam.requireCamera) parts.push("Camera");
  if (exam.autoSubmitOnLeave) parts.push(`Auto-submit ${exam.graceSeconds}s`);
  return parts.length > 0 ? parts.join(" · ") : "Off";
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
  }).format(value);
}

async function ExamsDashboard() {
  const rows = await db
    .select()
    .from(exams)
    .orderBy(desc(exams.createdAt));

  const attemptRows = await db
    .select({
      examId: examAttempts.examId,
      status: examAttempts.status,
      autoSubmitted: examAttempts.autoSubmitted,
      score: examAttempts.score,
    })
    .from(examAttempts);

  const attemptCounts = new Map<string, number>();
  for (const row of attemptRows) {
    attemptCounts.set(row.examId, (attemptCounts.get(row.examId) ?? 0) + 1);
  }

  const questionTotals = await db
    .select({
      examId: questions.examId,
      total: count(),
      points: sum(questions.points),
    })
    .from(questions)
    .groupBy(questions.examId);

  const questionTotalsByExam = new Map(
    questionTotals.map((row) => [
      row.examId,
      { questionCount: Number(row.total), totalPoints: Number(row.points ?? 0) },
    ]),
  );

  const students = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.role, "student"))
    .orderBy(asc(users.name));

  const appOrigin = await getAppOrigin();

  const tableRows: AdminExamRow[] = rows.map((exam) => {
    const totals = questionTotalsByExam.get(exam.id) ?? {
      questionCount: 0,
      totalPoints: 0,
    };
    return {
      id: exam.id,
      title: exam.title,
      subject: exam.subject,
      description: exam.description,
      durationMinutes: exam.durationMinutes,
      requireCamera: exam.requireCamera,
      autoSubmitOnLeave: exam.autoSubmitOnLeave,
      graceSeconds: exam.graceSeconds,
      status: exam.status,
      createdLabel: formatDate(exam.createdAt),
      proctoring: proctoringSummary(exam),
      attempts: attemptCounts.get(exam.id) ?? 0,
      questionCount: totals.questionCount,
      totalPoints: totals.totalPoints,
    };
  });

  const pointsByExam = new Map(
    tableRows.map((row) => [row.id, row.totalPoints]),
  );

  const scoreCounts = SCORE_BUCKETS.map(() => 0);
  for (const attempt of attemptRows) {
    if (attempt.status !== "submitted" || attempt.score === null) continue;
    const totalPoints = pointsByExam.get(attempt.examId) ?? 0;
    if (totalPoints <= 0) continue;
    const percent = Math.min(100, (attempt.score / totalPoints) * 100);
    const index = Math.min(SCORE_BUCKETS.length - 1, Math.floor(percent / 20));
    scoreCounts[index] += 1;
  }
  const scoreDistribution = SCORE_BUCKETS.map((range, index) => ({
    range,
    students: scoreCounts[index],
  }));

  const outcomeCounts = { submitted: 0, autoSubmitted: 0, inProgress: 0 };
  for (const attempt of attemptRows) {
    if (attempt.status === "in_progress") outcomeCounts.inProgress += 1;
    else if (attempt.autoSubmitted) outcomeCounts.autoSubmitted += 1;
    else outcomeCounts.submitted += 1;
  }
  const attemptOutcomes = [
    { name: "submitted", value: outcomeCounts.submitted },
    { name: "autoSubmitted", value: outcomeCounts.autoSubmitted },
    { name: "inProgress", value: outcomeCounts.inProgress },
  ];

  const examsPerMonth = buildExamSeries(rows.map((exam) => exam.createdAt));

  const total = rows.length;
  const live = rows.filter((exam) => exam.status === "live").length;
  const drafts = rows.filter((exam) => exam.status === "draft").length;
  const completed = rows.filter((exam) => exam.status === "completed").length;
  const totalAttempts = attemptRows.length;

  const stats = [
    {
      label: "Total exams",
      value: String(total),
      delta: `${drafts} draft${drafts === 1 ? "" : "s"}`,
      icon: FileQuestion,
      iconClassName: "bg-brand/10 text-brand",
    },
    {
      label: "Live now",
      value: String(live),
      delta: "Open to students",
      icon: CalendarClock,
      iconClassName: "bg-info/10 text-info",
    },
    {
      label: "Attempts",
      value: String(totalAttempts),
      delta: "Across all exams",
      icon: TrendingUp,
      iconClassName: "bg-warning/10 text-warning",
    },
    {
      label: "Completed",
      value: String(completed),
      delta: "Closed exams",
      icon: CircleCheck,
      iconClassName: "bg-success/10 text-success",
    },
  ];

  return (
    <>
      <section
        aria-label="Key metrics"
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
                <p className="text-muted-foreground mt-1 text-xs">
                  {stat.delta}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section aria-label="Charts" className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Exams per month</CardTitle>
            <CardDescription>Created over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <ExamsPerMonthChart data={examsPerMonth} />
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

        <Card>
          <CardHeader>
            <CardTitle>Attempt outcomes</CardTitle>
            <CardDescription>How attempts ended</CardDescription>
          </CardHeader>
          <CardContent>
            <AttemptOutcomeChart data={attemptOutcomes} />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>All exams</CardTitle>
          <CardDescription>
            {total === 0
              ? "Create your first exam to get started."
              : `${total} exam${total === 1 ? "" : "s"} in this workspace.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {total === 0 ? (
            <div className="border-border flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center">
              <p className="text-sm font-medium">No exams yet</p>
              <p className="text-muted-foreground max-w-sm text-sm">
                Build a multiple-choice exam with camera presence checks and
                automatic submission when students leave the screen.
              </p>
              <Button asChild>
                <Link href="/admin_dashboard/exams/new">
                  <Plus className="size-4" />
                  Create exam
                </Link>
              </Button>
            </div>
          ) : (
            <ExamsTable
              exams={tableRows}
              students={students}
              appOrigin={appOrigin}
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export default function AdminExamsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Exams</h1>
          <p className="text-muted-foreground text-sm">
            Create exams, choose proctoring rules and track participation.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin_dashboard/exams/new">
            <Plus className="size-4" />
            Create exam
          </Link>
        </Button>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <ExamsDashboard />
      </Suspense>
    </div>
  );
}
