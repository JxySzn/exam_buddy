import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { format } from "date-fns";
import { count, desc, eq, sum } from "drizzle-orm";
import { ArrowRight } from "lucide-react";

import { db } from "@/db";
import { withDbRetry } from "@/db/retry";
import { examAttempts, exams, questions, users } from "@/db/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  ScoreDistributionChart,
  SubmissionsPerMonthChart,
} from "./overview-charts";

export const metadata: Metadata = {
  title: "Overview — exam_buddy admin",
  description: "A snapshot of exams, students and results across your workspace.",
};

const SCORE_BUCKETS = ["0-19", "20-39", "40-59", "60-79", "80-100"];

function buildSubmissionSeries(dates: Date[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
      submissions: 0,
    };
  });

  const buckets = new Map(months.map((entry) => [entry.key, entry]));

  for (const date of dates) {
    const bucket = buckets.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.submissions += 1;
  }

  return months.map(({ month, submissions: total }) => ({
    month,
    submissions: total,
  }));
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function scoreBadgeClassName(percent: number | null) {
  if (percent === null) return "bg-muted text-muted-foreground";
  if (percent >= 80) return "bg-success/10 text-success";
  if (percent >= 50) return "bg-warning/10 text-warning";
  return "bg-destructive/10 text-destructive";
}

async function OverviewDashboard() {
  // Defer to request time so prerendering ships the Suspense fallback
  // instead of hitting the database while generating the static shell.
  await connection();

  const examRows = await withDbRetry(() =>
    db
      .select({
        id: exams.id,
        title: exams.title,
        subject: exams.subject,
        status: exams.status,
        createdAt: exams.createdAt,
      })
      .from(exams)
      .orderBy(desc(exams.createdAt)),
  );

  const userRows = await withDbRetry(() =>
    db
      .select({ role: users.role, createdAt: users.createdAt })
      .from(users),
  );

  const attemptRows = await withDbRetry(() =>
    db
      .select({
        examId: examAttempts.examId,
        status: examAttempts.status,
        score: examAttempts.score,
        startedAt: examAttempts.startedAt,
        submittedAt: examAttempts.submittedAt,
      })
      .from(examAttempts),
  );

  const questionTotals = await withDbRetry(() =>
    db
      .select({
        examId: questions.examId,
        total: count(),
        points: sum(questions.points),
      })
      .from(questions)
      .groupBy(questions.examId),
  );

  const recentSubmissionRows = await withDbRetry(() =>
    db
      .select({
        id: examAttempts.id,
        examId: exams.id,
        studentName: users.name,
        examTitle: exams.title,
        score: examAttempts.score,
        startedAt: examAttempts.startedAt,
        submittedAt: examAttempts.submittedAt,
      })
      .from(examAttempts)
      .innerJoin(users, eq(users.id, examAttempts.studentId))
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .where(eq(examAttempts.status, "submitted"))
      .orderBy(desc(examAttempts.submittedAt))
      .limit(10),
  );

  const now = new Date();
  const totalExams = examRows.length;
  const liveExams = examRows.filter((exam) => exam.status === "live").length;
  const draftExams = examRows.filter((exam) => exam.status === "draft").length;

  const studentRows = userRows.filter((user) => user.role === "student");
  const students = studentRows.length;
  const newStudentsThisMonth = studentRows.filter((user) => {
    const created = user.createdAt;
    return (
      created.getFullYear() === now.getFullYear() &&
      created.getMonth() === now.getMonth()
    );
  }).length;

  const pointsByExam = new Map(
    questionTotals.map((row) => [row.examId, Number(row.points ?? 0)]),
  );
  const totalQuestions = questionTotals.reduce(
    (sumTotal, row) => sumTotal + Number(row.total),
    0,
  );

  function percentFor(examId: string, score: number | null) {
    if (score === null) return null;
    const totalPoints = pointsByExam.get(examId) ?? 0;
    if (totalPoints <= 0) return null;
    return (score / totalPoints) * 100;
  }

  const submittedAttempts = attemptRows.filter(
    (attempt) => attempt.status === "submitted",
  );
  const submittedCount = submittedAttempts.length;

  const percents: number[] = [];
  const scoreCounts = SCORE_BUCKETS.map(() => 0);
  for (const attempt of submittedAttempts) {
    const percent = percentFor(attempt.examId, attempt.score);
    if (percent === null) continue;
    percents.push(percent);
    const capped = Math.min(100, percent);
    const index = Math.min(SCORE_BUCKETS.length - 1, Math.floor(capped / 20));
    scoreCounts[index] += 1;
  }
  const scoreDistribution = SCORE_BUCKETS.map((range, index) => ({
    range,
    students: scoreCounts[index],
  }));
  const averagePercent =
    percents.length > 0
      ? percents.reduce((sumTotal, percent) => sumTotal + percent, 0) /
        percents.length
      : null;

  const submissionsPerMonth = buildSubmissionSeries(
    submittedAttempts.map(
      (attempt) => attempt.submittedAt ?? attempt.startedAt,
    ),
  );

  const recentSubmissions = recentSubmissionRows.map((attempt) => {
    const submittedAt = attempt.submittedAt ?? attempt.startedAt;
    const percent = percentFor(attempt.examId, attempt.score);
    return {
      id: attempt.id,
      studentName: attempt.studentName,
      examTitle: attempt.examTitle,
      dateLabel: format(submittedAt, "MMM d, yyyy"),
      score: attempt.score ?? 0,
      totalPoints: pointsByExam.get(attempt.examId) ?? 0,
      percent: percent === null ? null : Math.round(percent),
    };
  });

  const stats = [
    {
      label: "Total exams",
      value: String(totalExams),
      delta: `${liveExams} live · ${draftExams} draft${draftExams === 1 ? "" : "s"}`,
    },
    {
      label: "Students",
      value: String(students),
      delta: `${newStudentsThisMonth} new this month`,
    },
    {
      label: "Questions",
      value: String(totalQuestions),
      delta: `Across ${totalExams} exam${totalExams === 1 ? "" : "s"}`,
    },
    {
      label: "Average score",
      value: averagePercent === null ? "—" : `${averagePercent.toFixed(1)}%`,
      delta: `${submittedCount} submitted attempt${submittedCount === 1 ? "" : "s"}`,
    },
  ];

  return (
    <>
      <section
        aria-label="Key metrics"
        className="bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <div key={stat.label} className="bg-card flex flex-col gap-3 p-5">
            <span className="text-muted-foreground text-sm">{stat.label}</span>
            <span className="text-3xl tracking-tight tabular-nums">
              {stat.value}
            </span>
            <span className="text-muted-foreground text-xs">{stat.delta}</span>
          </div>
        ))}
      </section>

      <section aria-label="Activity charts" className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Submissions per month</CardTitle>
            <CardDescription>
              Submitted attempts over the last 6 months
            </CardDescription>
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

      <section
        aria-labelledby="submissions-heading"
        className="bg-card border-border overflow-hidden rounded-xl border"
      >
        <div className="border-border flex items-center justify-between border-b px-5 py-4">
          <h2 id="submissions-heading" className="text-sm font-semibold">
            Recent submissions
          </h2>
          <Link
            href="/admin_dashboard/results"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium"
          >
            View all
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <Table>
          <TableHeader className="bg-muted [&_tr]:border-b">
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4 text-[13px] font-semibold">
                Student
              </TableHead>
              <TableHead className="px-4 text-[13px] font-semibold">
                Exam
              </TableHead>
              <TableHead className="px-4 text-[13px] font-semibold">
                Date
              </TableHead>
              <TableHead className="px-4 text-[13px] font-semibold">
                Score
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentSubmissions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-muted-foreground px-4 py-10 text-center text-sm"
                >
                  No submissions yet. Results will appear here once students
                  submit an exam.
                </TableCell>
              </TableRow>
            ) : (
              recentSubmissions.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/40">
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar size="sm">
                        <AvatarFallback>
                          {getInitials(item.studentName)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="max-w-[200px] truncate font-medium">
                        {item.studentName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="block max-w-[260px] truncate">
                      {item.examTitle}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground px-4 py-3 whitespace-nowrap tabular-nums">
                    {item.dateLabel}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-medium">
                        {item.score}
                        <span className="text-muted-foreground">
                          /{item.totalPoints}
                        </span>
                      </span>
                      <Badge
                        variant="secondary"
                        className={`h-6 px-2 font-semibold ${scoreBadgeClassName(item.percent)}`}
                      >
                        {item.percent === null ? "—" : `${item.percent}%`}
                      </Badge>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="text-muted-foreground text-sm">
          A snapshot of exams, students and results across your workspace.
        </p>
      </div>

      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewDashboard />
      </Suspense>
    </div>
  );
}
