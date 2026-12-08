export type SubmitReason =
  | "manual"
  | "tab_hidden"
  | "window_blur"
  | "face_lost"
  | "gaze_away"
  | "page_close"
  | "timeout";

export const SUBMIT_REASONS: SubmitReason[] = [
  "manual",
  "tab_hidden",
  "window_blur",
  "face_lost",
  "gaze_away",
  "page_close",
  "timeout",
];

export function isSubmitReason(value: unknown): value is SubmitReason {
  return (
    typeof value === "string" &&
    (SUBMIT_REASONS as string[]).includes(value)
  );
}

export type ExamRunnerExam = {
  id: string;
  title: string;
  subject: string;
  description: string | null;
  durationMinutes: number;
  requireCamera: boolean;
  autoSubmitOnLeave: boolean;
  graceSeconds: number;
  requireGazeCheck: boolean;
  lookAwayGraceSeconds: number;
};

export type ExamRunnerQuestion = {
  id: string;
  prompt: string;
  points: number;
  options: { id: string; label: string }[];
};

export type ExamRunnerAttempt = {
  id: string;
  startedAt: string;
  gazeStrikes: number;
};
