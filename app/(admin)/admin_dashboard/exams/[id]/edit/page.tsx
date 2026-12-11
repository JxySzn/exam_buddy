import { Suspense } from "react";
import { count, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import { examAttempts, exams } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { loadExamQuestionDrafts } from "@/lib/exams/queries";

import { ExamForm } from "../../exam-form";

async function EditExam({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Defer to request time so prerendering ships the Suspense fallback
  // instead of hitting the database while generating the static shell.
  await connection();

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const [exam] = await db.select().from(exams).where(eq(exams.id, id)).limit(1);
  if (!exam) {
    notFound();
  }

  const [attemptRow] = await db
    .select({ total: count() })
    .from(examAttempts)
    .where(eq(examAttempts.examId, id));

  const questions = await loadExamQuestionDrafts(id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Edit exam</h1>
          <p className="text-muted-foreground text-sm">
            Update the details, questions and proctoring rules for {exam.title}.
          </p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin_dashboard/exams">
            <ArrowLeft className="size-4" />
            Back to exams
          </Link>
        </Button>
      </div>

      <ExamForm
        examId={exam.id}
        questionsLocked={Number(attemptRow?.total ?? 0) > 0}
        initialValues={{
          title: exam.title,
          subject: exam.subject,
          description: exam.description,
          durationMinutes: exam.durationMinutes,
          graceSeconds: exam.graceSeconds,
          requireGazeCheck: exam.requireGazeCheck,
          lookAwayGraceSeconds: exam.lookAwayGraceSeconds,
          status: exam.status,
          requireCamera: exam.requireCamera,
          autoSubmitOnLeave: exam.autoSubmitOnLeave,
          questions,
        }}
      />
    </div>
  );
}

function EditExamSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-8 w-32" />
      </div>

      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
        <div className="flex gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 flex-1" />
        </div>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-10 w-40" />
      </div>
    </div>
  );
}

export default function EditExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EditExamSkeleton />}>
      <EditExam params={params} />
    </Suspense>
  );
}
