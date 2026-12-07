import { Suspense } from "react";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Clock, GraduationCap, LogOut, ShieldCheck } from "lucide-react";

import { db } from "@/db";
import { examAttempts, exams } from "@/db/schema";
import { signout } from "@/app/(auth)/actions";
import { requireStudent } from "@/lib/auth/dal";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function ExamList({ studentId }: { studentId: string }) {
  const liveExams = await db
    .select()
    .from(exams)
    .where(eq(exams.status, "live"))
    .orderBy(desc(exams.createdAt));

  const attempts = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.studentId, studentId));

  const attemptByExam = new Map(
    attempts.map((attempt) => [attempt.examId, attempt]),
  );

  if (liveExams.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No exams yet</CardTitle>
          <CardDescription>
            When your instructor publishes an exam, it will appear here.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {liveExams.map((exam) => {
        const attempt = attemptByExam.get(exam.id);
        const submitted = attempt?.status === "submitted";

        return (
          <Card key={exam.id}>
            <CardHeader>
              <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                {exam.subject}
              </p>
              <CardTitle>{exam.title}</CardTitle>
              <CardDescription>{exam.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  {exam.durationMinutes} min
                </span>
                {exam.requireCamera ? (
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5" />
                    Camera proctored
                  </span>
                ) : null}
                {exam.autoSubmitOnLeave ? (
                  <span className="inline-flex items-center gap-1.5 text-warning">
                    Leaves &gt; {exam.graceSeconds}s auto-submit
                  </span>
                ) : null}
              </div>

              {submitted ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground text-sm">
                    Submitted
                    {attempt?.score !== null &&
                    attempt?.score !== undefined
                      ? ` · ${attempt.score} points`
                      : ""}
                  </span>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/exam/${exam.id}`} prefetch={false}>
                      View result
                    </Link>
                  </Button>
                </div>
              ) : attempt ? (
                <Button asChild size="sm" className="w-fit">
                  <Link href={`/exam/${exam.id}`} prefetch={false}>
                    Continue exam
                  </Link>
                </Button>
              ) : (
                <Button asChild size="sm" className="w-fit">
                  <Link href={`/exam/${exam.id}`} prefetch={false}>
                    Start exam
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default async function StudentDashboardPage() {
  const user = await requireStudent();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-border flex h-16 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
        <span className="bg-foreground text-background flex size-8 items-center justify-center rounded-full">
          <GraduationCap className="size-4" />
        </span>
        <span className="text-base font-semibold tracking-tight">
          exam_buddy
        </span>
        <form action={signout} className="ml-auto">
          <Button type="submit" variant="ghost" size="sm">
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Hi {user.name.split(" ")[0]}
          </h1>
          <p className="text-muted-foreground text-sm">
            Your available exams. Read the proctoring rules before you start.
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-muted-foreground text-sm">Loading exams…</p>
          }
        >
          <ExamList studentId={user.id} />
        </Suspense>
      </main>
    </div>
  );
}
