import {
  CalendarClock,
  CircleCheck,
  FileQuestion,
  TrendingUp,
} from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";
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

const stats = [
  {
    label: "Total exams",
    value: "24",
    delta: "+3 this month",
    icon: FileQuestion,
    iconClassName: "bg-brand/10 text-brand",
  },
  {
    label: "Active now",
    value: "5",
    delta: "2 closing today",
    icon: CalendarClock,
    iconClassName: "bg-info/10 text-info",
  },
  {
    label: "Average score",
    value: "76.8%",
    delta: "+2.1% this month",
    icon: TrendingUp,
    iconClassName: "bg-warning/10 text-warning",
  },
  {
    label: "Pass rate",
    value: "84.8%",
    delta: "+1.6% this month",
    icon: CircleCheck,
    iconClassName: "bg-success/10 text-success",
  },
];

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

const exams = [
  { exam: "Biology 101 final", subject: "Biology", date: "Dec 02", students: 48, avgScore: "74%", status: "Live" },
  { exam: "Algebra II midterm", subject: "Mathematics", date: "Dec 04", students: 36, avgScore: "--", status: "Scheduled" },
  { exam: "World History quiz", subject: "History", date: "Nov 27", students: 52, avgScore: "81%", status: "Completed" },
  { exam: "Chemistry midterm", subject: "Chemistry", date: "Dec 06", students: 40, avgScore: "--", status: "Scheduled" },
  { exam: "Literature essay", subject: "English", date: "Nov 21", students: 31, avgScore: "78%", status: "Completed" },
];

function statusClassName(status: string) {
  if (status === "Live") return "bg-info/10 text-info";
  if (status === "Completed") return "bg-success/10 text-success";
  return "bg-warning/10 text-warning";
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
      </header>

      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Exams</h1>
          <p className="text-muted-foreground text-sm">
            Track exam schedules, participation and results.
          </p>
        </div>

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

        <section
          aria-label="Charts"
          className="grid gap-4 lg:grid-cols-3"
        >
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
            <CardDescription>Placeholder data</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Students</TableHead>
                  <TableHead className="text-right">Avg. score</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.map((item) => (
                  <TableRow key={item.exam}>
                    <TableCell className="font-medium">{item.exam}</TableCell>
                    <TableCell className="text-muted-foreground">{item.subject}</TableCell>
                    <TableCell className="text-muted-foreground">{item.date}</TableCell>
                    <TableCell className="text-right">{item.students}</TableCell>
                    <TableCell className="text-right">{item.avgScore}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
