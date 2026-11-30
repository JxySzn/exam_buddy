import {
  ChartLine,
  FileQuestion,
  ListFilter,
  TrendingUp,
  Users,
} from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";

const stats = [
  {
    label: "Active exams",
    value: "12",
    delta: "+3 this week",
    icon: FileQuestion,
    iconClassName: "bg-brand/10 text-brand",
  },
  {
    label: "Students",
    value: "248",
    delta: "+12% this month",
    icon: Users,
    iconClassName: "bg-info/10 text-info",
  },
  {
    label: "Questions",
    value: "1,204",
    delta: "+64 this week",
    icon: ListFilter,
    iconClassName: "bg-success/10 text-success",
  },
  {
    label: "Average score",
    value: "78.4%",
    delta: "+4.2% this month",
    icon: TrendingUp,
    iconClassName: "bg-warning/10 text-warning",
  },
];

const submissions = [
  { student: "Aisha Rahman", exam: "Biology 101", status: "Graded" },
  { student: "Liam Chen", exam: "Algebra II", status: "In review" },
  { student: "Sofia Rossi", exam: "World History", status: "Graded" },
];

const upcoming = [
  { exam: "Chemistry midterm", date: "Dec 04", time: "09:00" },
  { exam: "Physics quiz", date: "Dec 06", time: "11:30" },
  { exam: "Literature essay", date: "Dec 09", time: "14:00" },
];

function statusClassName(status: string) {
  if (status === "Graded") return "bg-success/10 text-success";
  return "bg-warning/10 text-warning";
}

export default function DashboardPage() {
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
          <span className="text-foreground font-medium">Overview</span>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ChartLine className="text-muted-foreground size-4" />
          <span className="text-muted-foreground text-sm">
            Exam Buddy admin
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-muted-foreground text-sm">
            A snapshot of exams, students and results across your workspace.
          </p>
        </div>

        <section
          aria-label="Key metrics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-card border-border rounded-lg border p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground text-sm">
                    {stat.label}
                  </span>
                  <span
                    className={`flex size-8 items-center justify-center rounded-md ${stat.iconClassName}`}
                  >
                    <Icon className="size-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-tight">
                  {stat.value}
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {stat.delta}
                </p>
              </div>
            );
          })}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section
            aria-labelledby="submissions-heading"
            className="bg-card border-border rounded-lg border"
          >
            <div className="border-border flex items-center justify-between border-b px-5 py-4">
              <h2 id="submissions-heading" className="text-sm font-semibold">
                Recent submissions
              </h2>
              <span className="text-muted-foreground text-xs">
                Last 7 days
              </span>
            </div>
            <ul className="divide-border divide-y">
              {submissions.map((item) => (
                <li
                  key={item.student}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {item.student}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {item.exam}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName(item.status)}`}
                  >
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="upcoming-heading"
            className="bg-card border-border rounded-lg border"
          >
            <div className="border-border flex items-center justify-between border-b px-5 py-4">
              <h2 id="upcoming-heading" className="text-sm font-semibold">
                Upcoming exams
              </h2>
              <span className="text-muted-foreground text-xs">Next 10 days</span>
            </div>
            <ul className="divide-border divide-y">
              {upcoming.map((item) => (
                <li
                  key={item.exam}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <p className="truncate text-sm font-medium">{item.exam}</p>
                  <div className="text-muted-foreground flex shrink-0 items-center gap-3 text-xs">
                    <span>{item.date}</span>
                    <span className="text-foreground font-medium">
                      {item.time}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
