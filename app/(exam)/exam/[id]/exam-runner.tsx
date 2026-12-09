"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from "lucide-react";

import { saveAnswerAction } from "@/app/(exam)/exam/[id]/actions";
import { QuestionNavigatorSheet } from "@/components/exams/question-navigator-sheet";
import { QuestionPager } from "@/components/exams/question-pager";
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

const EXAM_LINK_WINDOW = "exam_link_window";
const EXAM_LINK_WINDOW_FEATURES =
  "popup=yes,width=1100,height=760,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes";

const VIOLATION_LABELS: Record<SubmitReason, string> = {
  manual: "you submitted the exam",
  tab_hidden: "you switched away from the exam tab",
  window_blur: "the exam window lost focus",
  face_lost: "your face left the camera view",
  gaze_away: "you looked away from the screen",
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
  const linkWindowRef = useRef<Window | null>(null);
  const linkWatchRef = useRef<number | null>(null);
  const linkWindowOpenRef = useRef(false);
  const router = useRouter();
  const [answers, setAnswers] =
    useState<Record<string, string | null>>(initialAnswers);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [navigatorOpen, setNavigatorOpen] = useState(false);

  const answered = useMemo(
    () => questions.map((question) => Boolean(answers[question.id])),
    [answers, questions],
  );
  const answeredCount = answered.filter(Boolean).length;
  const currentQuestion = questions[currentIndex];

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

  const closeLinkWindow = useCallback(() => {
    if (linkWatchRef.current !== null) {
      window.clearInterval(linkWatchRef.current);
      linkWatchRef.current = null;
    }
    linkWindowRef.current?.close();
    linkWindowRef.current = null;
    linkWindowOpenRef.current = false;
  }, []);

  const openLinkWindow = useCallback(
    (url: string) => {
      const existing = linkWindowRef.current;
      if (existing && !existing.closed) {
        existing.location.href = url;
        existing.focus();
        return;
      }

      linkWindowOpenRef.current = true;
      const win = window.open(url, EXAM_LINK_WINDOW, EXAM_LINK_WINDOW_FEATURES);
      if (!win) {
        linkWindowOpenRef.current = false;
        setNotice(
          "The link was blocked. Allow pop-ups for this exam to open links.",
        );
        return;
      }

      linkWindowRef.current = win;
      linkWatchRef.current = window.setInterval(() => {
        if (!win.closed) return;
        closeLinkWindow();
        window.focus();
      }, 500);
    },
    [closeLinkWindow],
  );

  const handleLinkClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      event.preventDefault();
      event.stopPropagation();

      let url: URL;
      try {
        url = new URL(anchor.href);
      } catch {
        return;
      }
      if (url.protocol !== "http:" && url.protocol !== "https:") return;
      openLinkWindow(url.href);
    },
    [openLinkWindow],
  );

  useEffect(() => closeLinkWindow, [closeLinkWindow]);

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
      router.replace("/exam-submitted");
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
          router.replace("/exam-submitted");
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
    requireGazeCheck: exam.requireGazeCheck,
    autoSubmitOnLeave: exam.autoSubmitOnLeave,
    graceSeconds: exam.graceSeconds,
    lookAwayGraceSeconds: exam.lookAwayGraceSeconds,
    initialGazeStrikes: attempt.gazeStrikes,
    videoRef,
    onAutoSubmit: (reason) => {
      void submit(reason);
    },
    onViolation: (reason) => {
      void sendHeartbeat(reason);
    },
    onPageHide: handlePageHide,
    leaveSuspendedRef: linkWindowOpenRef,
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
  const warningActive = proctoring.phase === "warning";
  const graceActive = proctoring.graceRemaining !== null;
  const gazeOn = exam.requireCamera && exam.requireGazeCheck;
  const progressPercent =
    questions.length === 0 ? 0 : (answeredCount / questions.length) * 100;

  return (
    <div
      className="flex min-h-svh flex-col bg-background"
      onClickCapture={handleLinkClick}
      onAuxClickCapture={handleLinkClick}
    >
      <header className="border-border bg-background/95 sticky top-0 z-20 border-b backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-medium">{exam.title}</h1>
            <p className="text-muted-foreground truncate text-xs">
              {exam.subject}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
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
                className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${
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

            <QuestionNavigatorSheet
              answered={answered}
              currentIndex={currentIndex}
              onSelect={(index) => {
                setCurrentIndex(index);
                setNavigatorOpen(false);
              }}
              open={navigatorOpen}
              onOpenChange={setNavigatorOpen}
              disabled={submitting || questions.length === 0}
            />
          </div>
        </div>

        <div className="mx-auto w-full max-w-3xl px-4 pb-3">
          <div className="bg-muted h-1 w-full overflow-hidden rounded-full">
            <div
              className="bg-success h-full rounded-full transition-[width]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="text-muted-foreground mt-1.5 flex items-center justify-between text-xs tabular-nums">
            <span>
              {answeredCount} of {questions.length} answered
            </span>
            {questions.length > 0 ? (
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      {warningActive ? (
        <div
          className="border-danger/30 bg-danger/10 border-b px-4 py-2"
          aria-live="assertive"
        >
          <div className="text-danger mx-auto flex max-w-3xl items-center gap-2 text-sm font-medium">
            <Eye className="size-4 shrink-0" />
            <span>
              Look at the screen — warning {proctoring.warningNumber} of 3.
              {proctoring.warningNumber === 3
                ? " The next look-away starts a countdown that submits your exam."
                : " Look back at the exam to clear it."}
            </span>
          </div>
        </div>
      ) : null}

      {graceActive ? (
        <div
          className="border-danger/30 bg-danger/10 border-b px-4 py-2"
          aria-live="assertive"
        >
          <div className="text-danger mx-auto flex max-w-3xl items-center gap-2 text-sm font-medium">
            <ShieldAlert className="size-4 shrink-0" />
            <span>
              {proctoring.phase === "countdown"
                ? `Do not look away — submitting in ${proctoring.graceRemaining}s.`
                : `Auto-submitting in ${proctoring.graceRemaining}s — ${
                    proctoring.lastViolation
                      ? VIOLATION_LABELS[proctoring.lastViolation]
                      : "you left the exam"
                  }. Return to the exam now to cancel.`}
            </span>
          </div>
        </div>
      ) : null}

      {proctoring.soundBlocked ? (
        <div className="border-warning/30 bg-warning/10 border-b px-4 py-2">
          <div className="text-warning mx-auto flex max-w-3xl flex-wrap items-center gap-2 text-sm">
            <Volume2 className="size-4 shrink-0" />
            <span>The alarm is muted because the browser blocked sound.</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void proctoring.enableSound()}
            >
              Enable sound
            </Button>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="border-warning/30 bg-warning/10 border-b px-4 py-2">
          <p className="text-warning mx-auto max-w-3xl text-sm">{notice}</p>
        </div>
      ) : null}

      <main
        className={`mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 ${
          exam.requireCamera ? "pb-44" : ""
        }`}
      >
        {currentQuestion ? (
          <>
            <Card>
              <CardHeader className="gap-3">
                <CardDescription className="tabular-nums">
                  {currentQuestion.points}{" "}
                  {currentQuestion.points === 1 ? "point" : "points"}
                </CardDescription>
                <CardTitle className="text-xl leading-relaxed font-medium">
                  {currentQuestion.prompt}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={answers[currentQuestion.id] ?? undefined}
                  onValueChange={(value) =>
                    handleAnswer(currentQuestion.id, value)
                  }
                  disabled={submitting}
                  aria-label={`Question ${currentIndex + 1}`}
                  className="gap-3"
                >
                  {currentQuestion.options.map((option) => {
                    const optionId = `q-${currentQuestion.id}-${option.id}`;
                    const selected =
                      answers[currentQuestion.id] === option.id;
                    return (
                      <label
                        key={option.id}
                        htmlFor={optionId}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-base transition-colors ${
                          selected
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

            <QuestionPager
              total={questions.length}
              current={currentIndex}
              onChange={setCurrentIndex}
            />
          </>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>This exam has no questions yet</CardTitle>
              <CardDescription>
                Ask your instructor to add questions before the exam goes live.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        <div className="border-border flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground flex items-start gap-1.5 text-xs">
            <ShieldCheck className="mt-px size-3.5 shrink-0" />
            {gazeOn
              ? `Looking away sounds an alarm. Three warnings, then a ${exam.lookAwayGraceSeconds}-second countdown before the exam submits.`
              : exam.autoSubmitOnLeave
                ? `Leaving this screen for more than ${exam.graceSeconds}s submits the exam automatically.`
                : "Auto-submit on leaving is disabled for this exam."}
          </p>
          <div className="flex shrink-0 items-center gap-2">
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
        </div>
      </main>

      {exam.requireCamera ? (
        <div className="bg-card border-border fixed right-4 bottom-4 z-30 w-44 overflow-hidden rounded-xl border shadow-lg">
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
                <CameraOff className="text-danger size-3.5" />
                <span className="text-danger">Camera blocked</span>
              </>
            ) : !proctoring.facePresent ? (
              <>
                <span className="bg-warning size-2 rounded-full" />
                <span className="text-warning">No face in view</span>
              </>
            ) : gazeOn && !proctoring.gazeReady ? (
              <>
                <span className="bg-muted-foreground size-2 animate-pulse rounded-full" />
                <span className="text-muted-foreground">Calibrating gaze…</span>
              </>
            ) : gazeOn && proctoring.lookingAway ? (
              <>
                <Eye className="text-danger size-3.5" />
                <span className="text-danger">Look at the screen</span>
              </>
            ) : (
              <>
                <span className="bg-success size-2 rounded-full" />
                <span className="text-success">
                  {gazeOn ? "Eyes on screen" : "Face detected"}
                </span>
              </>
            )}
          </div>
        </div>
      ) : null}

      {cameraBlocked ? (
        <div className="bg-background/95 fixed inset-0 z-40 flex items-center justify-center p-6 backdrop-blur">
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
