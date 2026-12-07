import { Suspense } from "react";
import Link from "next/link";
import { desc, count } from "drizzle-orm";
import {
  CalendarClock,
  CircleCheck,
  FileQuestion,
  Plus,
  TrendingUp,
} from "lucide-react";

import { db } from "@/db";
import { examAttempts, exams } from "@/db/schema";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  ExamsPerMonthChart,
  PassRateChart,
  ScoreDistributionChart,
} from "./exams-charts";

const examsPerMonth = [
  { month: "Jul", exams: 3 },
  { month: "Aug", exams: 5 },
  { month: "Sep", exams: 4 },
  { month: "Oct", exams: 6 },
  { month: "Nov", exams: 3 },
  { month: "Dec", exams: 3 },
];

const scoreDistribution = [
  { range: "0-19", students: 4 },
  { range: "20-39", students: 11 },
  { range: "40-59", students: 26 },
  { range: "60-79", students: 58 },
  { range: "80-100", students: 41 },
];

const passRate = [
  { name: "passed", value: 212 },
  { name: "failed", value: 38 },
];

function statusClassName(status: string) {
  if (status === "live") return "bg-info/10 text-info";
  if (status === "completed") return "bg-success/10 text-success";
  return "bg-warning/10 text-warning";
}

function statusLabel(status: string) {
  if (status === "live") return "Live";
  if (status === "completed") return "Completed";
  return "Draft";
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
    .select({ examId: examAttempts.examId, total: count() })
    .from(examAttempts)
    .groupBy(examAttempts.examId);

  const attemptCounts = new Map(
    attemptRows.map((row) => [row.examId, row.total]),
  );

  const total = rows.length;
  const live = rows.filter((exam) => exam.status === "live").length;
  const drafts = rows.filter((exam) => exam.status === "draft").length;
  const completed = rows.filter((exam) => exam.status === "completed").length;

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
      value: String(
        attemptRows.reduce((sum, row) => sum + Number(row.total), 0),
      ),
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
            <CardDescription>Last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <ExamsPerMonthChart data={examsPerMonth} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Score distribution</CardTitle>
            <CardDescription>All completed exams</CardDescription>
          </CardHeader>
          <CardContent>
            <ScoreDistributionChart data={scoreDistribution} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pass rate</CardTitle>
            <CardDescription>Overall outcome</CardDescription>
          </CardHeader>
          <CardContent>
            <PassRateChart data={passRate} />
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Proctoring</TableHead>
                  <TableHead className="text-right">Attempts</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell className="font-medium">{exam.title}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {exam.subject}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(exam.createdAt)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {proctoringSummary(exam)}
                    </TableCell>
                    <TableCell className="text-right">
                      {attemptCounts.get(exam.id) ?? 0}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName(exam.status)}`}
                      >
                        {statusLabel(exam.status)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default function AdminExamsPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-border flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <span className="bg-border h-4 w-px" />
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex items-center gap-2 text-sm"
        >
          <span>Dashboard</span>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium">Exams</span>
        </nav>
        <Button asChild size="sm" className="ml-auto">
          <Link href="/admin_dashboard/exams/new">
            <Plus className="size-4" />
            Create exam
          </Link>
        </Button>
      </header>

      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Exams</h1>
          <p className="text-muted-foreground text-sm">
            Create exams, choose proctoring rules and track participation.
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-muted-foreground text-sm">Loading exams…</p>
          }
        >
          <ExamsDashboard />
        </Suspense>
      </main>
    </div>
  );
}
