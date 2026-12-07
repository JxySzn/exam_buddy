"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { saveAnswerAction } from "@/app/(student)/exam/[id]/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useProctoring } from "@/hooks/use-proctoring";
import type {
  ExamRunnerAttempt,
  ExamRunnerExam,
  ExamRunnerQuestion,
  SubmitReason,
} from "@/lib/exams/types";

type ExamRunnerProps = {
  exam: ExamRunnerExam;
  attempt: ExamRunnerAttempt;
  questions: ExamRunnerQuestion[];
  initialAnswers: Record<string, string | null>;
};

function formatTime(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(rest)}`
    : `${pad(minutes)}:${pad(rest)}`;
}

const VIOLATION_LABELS: Record<SubmitReason, string> = {
  manual: "you submitted the exam",
  tab_hidden: "you switched away from the exam tab",
  window_blur: "the exam window lost focus",
  face_lost: "your face left the camera view",
  page_close: "you tried to close the exam",
  timeout: "the grace period expired",
};

export function ExamRunner({
  exam,
  attempt,
  questions,
  initialAnswers,
}: ExamRunnerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const submittedRef = useRef(false);
  const router = useRouter();
  const [answers, setAnswers] =
    useState<Record<string, string | null>>(initialAnswers);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const totalPoints = useMemo(
    () => questions.reduce((sum, question) => sum + question.points, 0),
    [questions],
  );
  const answeredCount = useMemo(
    () => questions.filter((question) => answers[question.id]).length,
    [answers, questions],
  );

  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(
      0,
      Math.round(
        (new Date(attempt.startedAt).getTime() +
          exam.durationMinutes * 60_000 -
          Date.now()) /
          1000,
      ),
    ),
  );

  const submit = useCallback(
    async (reason: SubmitReason) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        await fetch(`/api/attempts/${attempt.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
          keepalive: true,
        });
      } catch {
        // The server heartbeat safety net will finalize the attempt.
      }
      router.refresh();
    },
    [attempt.id, router],
  );

  const sendHeartbeat = useCallback(
    async (violation?: SubmitReason) => {
      try {
        const response = await fetch(
          `/api/attempts/${attempt.id}/heartbeat`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(violation ? { violation } : {}),
          },
        );
        const data = (await response.json().catch(() => ({}))) as {
          submitted?: boolean;
        };
        if (data.submitted && !submittedRef.current) {
          submittedRef.current = true;
          router.refresh();
        }
      } catch {
        // Ignore transient network errors.
      }
    },
    [attempt.id, router],
  );

  const handlePageHide = useCallback(() => {
    if (submittedRef.current) return;
    const blob = new Blob([JSON.stringify({ reason: "page_close" })], {
      type: "application/json",
    });
    navigator.sendBeacon(
      `/api/attempts/${attempt.id}/submit?reason=page_close`,
      blob,
    );
  }, [attempt.id]);

  const proctoring = useProctoring({
    enabled: true,
    requireCamera: exam.requireCamera,
    autoSubmitOnLeave: exam.autoSubmitOnLeave,
    graceSeconds: exam.graceSeconds,
    videoRef,
    onAutoSubmit: (reason) => {
      void submit(reason);
    },
    onViolation: (reason) => {
      void sendHeartbeat(reason);
    },
    onPageHide: handlePageHide,
  });

  // Heartbeat keeps lastSeenAt fresh and re-enables server-side enforcement.
  useEffect(() => {
    void sendHeartbeat();
    const id = window.setInterval(() => {
      void sendHeartbeat();
    }, 5000);
    return () => window.clearInterval(id);
  }, [sendHeartbeat]);

  // Exam duration countdown.
  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) {
      void submit("timeout");
    }
  }, [secondsLeft, submit]);

  const handleAnswer = useCallback(
    (questionId: string, optionId: string) => {
      setAnswers((current) => ({ ...current, [questionId]: optionId }));
      void saveAnswerAction({
        attemptId: attempt.id,
        questionId,
        optionId,
      }).then((result) => {
        if (!result.ok) {
          setNotice("Your last answer could not be saved. Re-select it.");
        }
      });
    },
    [attempt.id],
  );

  const cameraBlocked = exam.requireCamera && !proctoring.cameraReady;
  const graceActive = proctoring.graceRemaining !== null;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-20 border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
              {exam.subject}
            </p>
            <h1 className="truncate text-lg font-semibold tracking-tight">
              {exam.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                secondsLeft <= 60
                  ? "bg-danger/10 text-danger"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <Clock className="size-3.5" />
              {formatTime(secondsLeft)}
            </span>

            {exam.requireCamera ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                  proctoring.facePresent
                    ? "bg-success/10 text-success"
                    : "bg-warning/10 text-warning"
                }`}
              >
                {proctoring.facePresent ? (
                  <Camera className="size-3.5" />
                ) : (
                  <CameraOff className="size-3.5" />
                )}
                {proctoring.facePresent ? "Face detected" : "No face"}
              </span>
            ) : null}

            <Button
              type="button"
              size="sm"
              onClick={() => void submit("manual")}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Submit exam
            </Button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-4xl px-4 pb-2">
          <div className="bg-muted h-1 w-full overflow-hidden rounded-full">
            <div
              className="bg-brand h-full rounded-full transition-[width]"
              style={{
                width: `${questions.length === 0 ? 0 : (answeredCount / questions.length) * 100}%`,
              }}
            />
          </div>
          <p className="text-muted-foreground mt-1 text-xs">
            {answeredCount} of {questions.length} answered · {totalPoints} points
          </p>
        </div>
      </header>

      {graceActive ? (
        <div className="border-b border-danger/30 bg-danger/10 px-4 py-2">
          <div className="mx-auto flex max-w-4xl items-center gap-2 text-sm font-medium text-danger">
            <ShieldAlert className="size-4 shrink-0" />
            <span>
              Auto-submitting in {proctoring.graceRemaining}s —{" "}
              {proctoring.lastViolation
                ? VIOLATION_LABELS[proctoring.lastViolation]
                : "you left the exam"}
              . Return to the exam now to cancel.
            </span>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="border-b border-warning/30 bg-warning/10 px-4 py-2">
          <p className="mx-auto max-w-4xl text-sm text-warning">{notice}</p>
        </div>
      ) : null}

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {questions.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>This exam has no questions yet</CardTitle>
              <CardDescription>
                Ask your instructor to add questions before the exam goes live.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <ol className="flex flex-col gap-4">
            {questions.map((question, index) => (
              <li key={question.id}>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base leading-relaxed">
                      <span className="text-muted-foreground mr-2">
                        {index + 1}.
                      </span>
                      {question.prompt}
                    </CardTitle>
                    <CardDescription>
                      {question.points}{" "}
                      {question.points === 1 ? "point" : "points"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup
                      value={answers[question.id] ?? undefined}
                      onValueChange={(value) =>
                        handleAnswer(question.id, value)
                      }
                      disabled={submitting}
                      aria-label={`Question ${index + 1}`}
                    >
                      {question.options.map((option) => {
                        const optionId = `q-${question.id}-${option.id}`;
                        return (
                          <label
                            key={option.id}
                            htmlFor={optionId}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                              answers[question.id] === option.id
                                ? "border-brand bg-brand/5"
                                : "border-border hover:bg-muted/50"
                            }`}
                          >
                            <RadioGroupItem id={optionId} value={option.id} />
                            <span>{option.label}</span>
                          </label>
                        );
                      })}
                    </RadioGroup>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">
            <ShieldCheck className="mr-1 inline size-3.5" />
            {exam.autoSubmitOnLeave
              ? `Leaving this screen for more than ${exam.graceSeconds}s submits the exam automatically.`
              : "Auto-submit on leaving is disabled for this exam."}
          </p>
          <Button
            type="button"
            onClick={() => void submit("manual")}
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            Submit exam
          </Button>
        </div>
      </main>

      {exam.requireCamera ? (
        <div className="bg-card fixed right-4 bottom-4 z-30 w-44 overflow-hidden rounded-xl border border-border shadow-lg">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="aspect-4/3 w-full scale-x-[-1] bg-black object-cover"
          />
          <div className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium">
            {proctoring.cameraError ? (
              <>
                <CameraOff className="size-3.5 text-danger" />
                <span className="text-danger">Camera blocked</span>
              </>
            ) : proctoring.facePresent ? (
              <>
                <span className="size-2 rounded-full bg-success" />
                <span className="text-success">Face detected</span>
              </>
            ) : (
              <>
                <span className="size-2 rounded-full bg-warning" />
                <span className="text-warning">No face in view</span>
              </>
            )}
          </div>
        </div>
      ) : null}

      {cameraBlocked ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/95 p-6 backdrop-blur">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="size-5" />
                Camera check required
              </CardTitle>
              <CardDescription>
                This exam uses camera proctoring. Allow camera access to begin.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {proctoring.cameraError ? (
                <p className="text-danger text-sm">{proctoring.cameraError}</p>
              ) : (
                <p className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  Starting camera…
                </p>
              )}
              <Button
                type="button"
                onClick={() => window.location.reload()}
                variant="outline"
              >
                Retry camera
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
