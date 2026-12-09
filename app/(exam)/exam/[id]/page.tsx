import { Suspense, type ReactNode } from "react";
import { and, asc, eq, inArray } from "drizzle-orm";
import { BookOpen, Clock, Eye, ListChecks, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { db } from "@/db";
import {
  attemptAnswers,
  examAttempts,
  exams,
  questionOptions,
  questions,
  users,
} from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { getOrOpenAttempt } from "@/lib/exams/attempts";
import type { ExamRunnerQuestion } from "@/lib/exams/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

import { startExamAction } from "./actions";
import { ExamLogin } from "./exam-login";
import { ExamRunner } from "./exam-runner";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const REASON_LABELS: Record<string, string> = {
  manual: "submitted by you",
  tab_hidden: "auto-submitted after switching tabs",
  window_blur: "auto-submitted after the window lost focus",
  face_lost: "auto-submitted because your face left the camera",
  gaze_away: "auto-submitted because you looked away from the screen",
  page_close: "auto-submitted when the exam was closed",
  timeout: "auto-submitted after time away",
};

function CenteredCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg">{children}</div>
    </div>
  );
}

function ExamLoading() {
  return (
    <CenteredCard>
      <Card>
        <CardContent className="flex items-center justify-center gap-3 py-10">
          <Spinner className="size-5" />
          <span className="text-muted-foreground text-sm">Loading exam…</span>
        </CardContent>
      </Card>
    </CenteredCard>
  );
}

// The exam body reads params, session cookies and live attempt data, so it all
// has to run at request time. Keeping it behind Suspense gives the route a
// static shell instead of blocking prerendering.
export default function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ExamLoading />}>
      <ExamContent params={params} />
    </Suspense>
  );
}

async function ExamContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    notFound();
  }

  const [exam] = await db.select().from(exams).where(eq(exams.id, id)).limit(1);

  if (!exam) {
    notFound();
  }

  const session = await getSession();
  const [user] =
    session?.role === "student"
      ? await db
          .select({ id: users.id, name: users.name, email: users.email })
          .from(users)
          .where(eq(users.id, session.sub))
          .limit(1)
      : [];

  if (exam.status !== "live") {
    return (
      <CenteredCard>
        <Card>
          <CardHeader>
            <CardTitle>This exam is not open</CardTitle>
            <CardDescription>
              {exam.title} is currently {exam.status}. Check back when your
              instructor opens it.
            </CardDescription>
          </CardHeader>
          {user ? (
            <CardContent>
              <Button asChild variant="outline">
                <Link href="/student_dashboard">Back to dashboard</Link>
              </Button>
            </CardContent>
          ) : null}
        </Card>
      </CenteredCard>
    );
  }

  if (!user) {
    return (
      <CenteredCard>
        <ExamLogin
          examId={exam.id}
          examTitle={exam.title}
          examSubject={exam.subject}
        />
      </CenteredCard>
    );
  }

  const [existingAttempt] = await db
    .select()
    .from(examAttempts)
    .where(
      and(
        eq(examAttempts.examId, exam.id),
        eq(examAttempts.studentId, user.id),
      ),
    )
    .limit(1);

  if (!existingAttempt) {
    return (
      <div className="min-h-svh bg-background">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 px-8 py-16 lg:gap-16 lg:py-24">
          <header className="flex flex-col gap-4">
            <p className="text-muted-foreground text-sm font-medium tracking-wider uppercase lg:text-base">
              Exam
            </p>
            <h1 className="text-4xl font-semibold tracking-tight lg:text-6xl">
              {exam.title}
            </h1>
            <p className="text-muted-foreground text-lg lg:text-xl">
              {exam.description ?? exam.subject}
            </p>
          </header>

          <section className="flex flex-col">
            <ul className="text-muted-foreground flex flex-col divide-y text-lg lg:text-xl">
              <li className="flex items-center gap-4 py-5">
                <BookOpen className="size-5 shrink-0" />
                {exam.subject}
              </li>
              <li className="flex items-center gap-4 py-5">
                <Clock className="size-5 shrink-0" />
                {exam.durationMinutes} minutes
              </li>
              <li className="flex items-center gap-4 py-5">
                <ListChecks className="size-5 shrink-0" />
                {exam.requireCamera
                  ? "Camera proctoring is on"
                  : "Camera proctoring is off"}
              </li>
              {exam.requireCamera && exam.requireGazeCheck ? (
                <li className="text-warning flex items-center gap-4 py-5">
                  <Eye className="size-5 shrink-0" />
                  Looking away sounds an alarm — 3 warnings, then a{" "}
                  {exam.lookAwayGraceSeconds}s countdown
                </li>
              ) : null}
              {exam.autoSubmitOnLeave ? (
                <li className="text-warning flex items-center gap-4 py-5">
                  <ShieldAlert className="size-5 shrink-0" />
                  Leaving for more than {exam.graceSeconds}s submits the exam
                </li>
              ) : null}
            </ul>
          </section>

          {exam.requireCamera ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold lg:text-2xl">
                Before you start
              </h2>
              <p className="text-muted-foreground text-base leading-relaxed lg:text-lg">
                Your browser will ask for camera access. A human face must stay
                in view for the whole exam.
              </p>
            </section>
          ) : null}

          <footer className="flex flex-col gap-6 border-t pt-10 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-base lg:text-lg">
              Signed in as {user.email}
            </p>
            <form action={startExamAction.bind(null, exam.id)}>
              <Button
                type="submit"
                size="lg"
                className="h-14 w-full px-10 text-base lg:h-16 lg:text-lg sm:w-auto"
              >
                Start exam
              </Button>
            </form>
          </footer>
        </div>
      </div>
    );
  }

  const { attempt } = await getOrOpenAttempt({
    examId: exam.id,
    studentId: user.id,
    graceSeconds: exam.graceSeconds,
    autoSubmitOnLeave: exam.autoSubmitOnLeave,
  });

  const questionRows = await db
    .select()
    .from(questions)
    .where(eq(questions.examId, exam.id))
    .orderBy(asc(questions.position));

  const optionRows =
    questionRows.length > 0
      ? await db
          .select()
          .from(questionOptions)
          .where(
            inArray(
              questionOptions.questionId,
              questionRows.map((question) => question.id),
            ),
          )
          .orderBy(asc(questionOptions.position))
      : [];

  if (attempt.status === "submitted") {
    return (
      <CenteredCard>
        <Card>
          <CardHeader>
            <CardTitle>Exam submitted</CardTitle>
            <CardDescription>
              {exam.title} ·{" "}
              {REASON_LABELS[attempt.submitReason ?? "manual"] ??
                attempt.submitReason}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-semibold tracking-tight">
                {attempt.score ?? 0}
              </span>
            </div>
            <p className="text-muted-foreground text-sm">
              {attempt.autoSubmitted
                ? "This attempt was submitted automatically by proctoring."
                : "This attempt was submitted normally."}
            </p>
            <Button asChild variant="outline">
              <Link href="/student_dashboard">Back to dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </CenteredCard>
    );
  }

  const runnerQuestions: ExamRunnerQuestion[] = questionRows.map(
    (question) => ({
      id: question.id,
      prompt: question.prompt,
      points: question.points,
      options: optionRows
        .filter((option) => option.questionId === question.id)
        .map((option) => ({ id: option.id, label: option.label })),
    }),
  );

  const answerRows = await db
    .select()
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attempt.id));

  const initialAnswers: Record<string, string | null> = {};
  for (const answer of answerRows) {
    initialAnswers[answer.questionId] = answer.selectedOptionId;
  }

  return (
    <ExamRunner
      exam={{
        id: exam.id,
        title: exam.title,
        subject: exam.subject,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        requireCamera: exam.requireCamera,
        autoSubmitOnLeave: exam.autoSubmitOnLeave,
        graceSeconds: exam.graceSeconds,
        requireGazeCheck: exam.requireGazeCheck,
        lookAwayGraceSeconds: exam.lookAwayGraceSeconds,
      }}
      attempt={{
        id: attempt.id,
        startedAt: attempt.startedAt.toISOString(),
        gazeStrikes: attempt.gazeStrikes,
      }}
      questions={runnerQuestions}
      initialAnswers={initialAnswers}
    />
  );
}
