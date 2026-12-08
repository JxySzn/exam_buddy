"use client";

import { useActionState, useMemo, useState, type FormEvent } from "react";
import { Info, Plus, Trash2 } from "lucide-react";

import { QuestionPager } from "@/components/exams/question-pager";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { QuestionInput } from "@/lib/exams/definitions";

import { createExamAction, updateExamAction } from "./actions";

type OptionDraft = { label: string; isCorrect: boolean };
type QuestionDraft = { prompt: string; points: number; options: OptionDraft[] };

export type ExamFormInitialValues = {
  title: string;
  subject: string;
  description: string | null;
  durationMinutes: number;
  graceSeconds: number;
  requireGazeCheck: boolean;
  lookAwayGraceSeconds: number;
  status: "draft" | "live" | "completed";
  requireCamera: boolean;
  autoSubmitOnLeave: boolean;
  questions: QuestionInput[];
};

function emptyQuestion(): QuestionDraft {
  return {
    prompt: "",
    points: 1,
    options: [
      { label: "", isCorrect: true },
      { label: "", isCorrect: false },
      { label: "", isCorrect: false },
      { label: "", isCorrect: false },
    ],
  };
}

function isQuestionComplete(question: QuestionDraft) {
  return (
    question.prompt.trim().length > 0 &&
    question.options.every((option) => option.label.trim().length > 0)
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages || messages.length === 0) return null;
  return (
    <FieldDescription className="text-danger">
      {messages.join(" ")}
    </FieldDescription>
  );
}

export function ExamForm({
  examId,
  initialValues,
  questionsLocked = false,
}: {
  examId?: string;
  initialValues?: ExamFormInitialValues;
  questionsLocked?: boolean;
}) {
  const isEdit = Boolean(examId);
  const formAction = useMemo(
    () =>
      examId ? updateExamAction.bind(null, examId) : createExamAction,
    [examId],
  );
  const [state, action, pending] = useActionState(formAction, undefined);
  const [questions, setQuestions] = useState<QuestionDraft[]>(() =>
    initialValues && initialValues.questions.length > 0
      ? initialValues.questions.map((question) => ({
          prompt: question.prompt,
          points: question.points,
          options: question.options.map((option) => ({
            label: option.label,
            isCorrect: option.isCorrect,
          })),
        }))
      : [emptyQuestion()],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [requireCamera, setRequireCamera] = useState(
    initialValues?.requireCamera ?? true,
  );
  const [autoSubmitOnLeave, setAutoSubmitOnLeave] = useState(
    initialValues?.autoSubmitOnLeave ?? true,
  );
  const [requireGazeCheck, setRequireGazeCheck] = useState(
    initialValues?.requireGazeCheck ?? true,
  );
  const [graceSeconds, setGraceSeconds] = useState(
    initialValues?.graceSeconds ?? 10,
  );
  const [lookAwayGraceSeconds, setLookAwayGraceSeconds] = useState(
    initialValues?.lookAwayGraceSeconds ?? 10,
  );

  const question = questions[activeIndex] ?? questions[0];

  const updateQuestion = (index: number, patch: Partial<QuestionDraft>) => {
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question,
      ),
    );
  };

  const updateOption = (
    questionIndex: number,
    optionIndex: number,
    patch: Partial<OptionDraft>,
  ) => {
    setQuestions((current) =>
      current.map((question, index) =>
        index === questionIndex
          ? {
              ...question,
              options: question.options.map((option, oIndex) =>
                oIndex === optionIndex ? { ...option, ...patch } : option,
              ),
            }
          : question,
      ),
    );
  };

  const markCorrect = (questionIndex: number, optionIndex: number) => {
    setQuestions((current) =>
      current.map((question, index) =>
        index === questionIndex
          ? {
              ...question,
              options: question.options.map((option, oIndex) => ({
                ...option,
                isCorrect: oIndex === optionIndex,
              })),
            }
          : question,
      ),
    );
  };

  const addOption = (questionIndex: number) => {
    setQuestions((current) =>
      current.map((question, index) =>
        index === questionIndex
          ? {
              ...question,
              options: [
                ...question.options,
                { label: "", isCorrect: false },
              ],
            }
          : question,
      ),
    );
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    setQuestions((current) =>
      current.map((question, index) => {
        if (index !== questionIndex || question.options.length <= 2) {
          return question;
        }
        const options = question.options.filter(
          (_, oIndex) => oIndex !== optionIndex,
        );
        if (!options.some((option) => option.isCorrect)) {
          options[0] = { ...options[0], isCorrect: true };
        }
        return { ...question, options };
      }),
    );
  };

  const addQuestion = () => {
    setQuestions((current) => [...current, emptyQuestion()]);
    setActiveIndex(questions.length);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((current) =>
      current.filter((_, questionIndex) => questionIndex !== index),
    );
    setActiveIndex((current) =>
      Math.min(
        index < current ? current - 1 : current,
        questions.length - 2,
      ),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const firstIncomplete = questions.findIndex(
      (item) => !isQuestionComplete(item),
    );
    if (firstIncomplete !== -1) {
      event.preventDefault();
      setActiveIndex(firstIncomplete);
      setQuestionError(
        `Question ${firstIncomplete + 1} needs a prompt and text for every option.`,
      );
      return;
    }
    setQuestionError(null);
  };

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
    >
      <input
        type="hidden"
        name="questions"
        value={JSON.stringify(questions)}
      />
      <input
        type="hidden"
        name="requireCamera"
        value={requireCamera ? "on" : ""}
      />
      <input
        type="hidden"
        name="autoSubmitOnLeave"
        value={autoSubmitOnLeave ? "on" : ""}
      />
      <input
        type="hidden"
        name="requireGazeCheck"
        value={requireGazeCheck ? "on" : ""}
      />
      <input type="hidden" name="graceSeconds" value={graceSeconds} />
      <input
        type="hidden"
        name="lookAwayGraceSeconds"
        value={lookAwayGraceSeconds}
      />

      {state?.error ? (
        <div className="border-danger/30 bg-danger/10 text-danger rounded-lg border px-4 py-3 text-sm">
          {state.error}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Exam details</CardTitle>
          <CardDescription>
            Basic information students see before they start.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!state?.fieldErrors?.title}>
            <FieldLabel htmlFor="title">Title</FieldLabel>
            <Input
              id="title"
              name="title"
              placeholder="Biology 101 final"
              defaultValue={initialValues?.title}
              aria-invalid={!!state?.fieldErrors?.title}
            />
            <FieldError messages={state?.fieldErrors?.title} />
          </Field>

          <Field data-invalid={!!state?.fieldErrors?.subject}>
            <FieldLabel htmlFor="subject">Subject</FieldLabel>
            <Input
              id="subject"
              name="subject"
              placeholder="Biology"
              defaultValue={initialValues?.subject}
              aria-invalid={!!state?.fieldErrors?.subject}
            />
            <FieldError messages={state?.fieldErrors?.subject} />
          </Field>

          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="description">Description</FieldLabel>
            <Textarea
              id="description"
              name="description"
              placeholder="What this exam covers…"
              rows={3}
              defaultValue={initialValues?.description ?? ""}
            />
          </Field>

          <Field data-invalid={!!state?.fieldErrors?.durationMinutes}>
            <FieldLabel htmlFor="durationMinutes">
              Duration (minutes)
            </FieldLabel>
            <Input
              id="durationMinutes"
              name="durationMinutes"
              type="number"
              min={1}
              max={600}
              defaultValue={initialValues?.durationMinutes ?? 30}
              aria-invalid={!!state?.fieldErrors?.durationMinutes}
            />
            <FieldError messages={state?.fieldErrors?.durationMinutes} />
          </Field>

          <Field>
            <FieldLabel htmlFor="status">Status</FieldLabel>
            <select
              id="status"
              name="status"
              defaultValue={initialValues?.status ?? "live"}
              className="border-input bg-transparent focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full rounded-lg border px-2.5 text-sm outline-none focus-visible:ring-3"
            >
              <option value="draft">Draft (hidden)</option>
              <option value="live">Live (students can take it)</option>
              <option value="completed">Completed</option>
            </select>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Proctoring</CardTitle>
          <CardDescription>
            Decide what happens when a student leaves the exam.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">Require camera</span>
              <span className="text-muted-foreground text-xs">
                Runs face-presence detection. If the face leaves the frame, the
                grace timer starts.
              </span>
            </div>
            <Switch
              checked={requireCamera}
              onCheckedChange={setRequireCamera}
              aria-label="Require camera"
            />
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">Watch eye gaze</span>
              <span className="text-muted-foreground text-xs">
                Sounds an alarm when the student looks away from the screen.
                Three warnings, then a spoken countdown that submits the exam.
                Requires the camera.
              </span>
            </div>
            <Switch
              checked={requireGazeCheck}
              onCheckedChange={setRequireGazeCheck}
              disabled={!requireCamera}
              aria-label="Watch eye gaze"
            />
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">
                Auto-submit on leaving
              </span>
              <span className="text-muted-foreground text-xs">
                Submits when the student switches tabs, minimizes, or closes the
                exam. Server-enforced, so it cannot be bypassed by disabling
                JavaScript.
              </span>
            </div>
            <Switch
              checked={autoSubmitOnLeave}
              onCheckedChange={setAutoSubmitOnLeave}
              aria-label="Auto-submit on leaving"
            />
          </div>

          <Field
            data-invalid={!!state?.fieldErrors?.graceSeconds}
            className="max-w-xs"
          >
            <FieldLabel htmlFor="graceSeconds">
              Grace period (seconds)
            </FieldLabel>
            <Input
              id="graceSeconds"
              type="number"
              min={5}
              max={300}
              value={graceSeconds}
              onChange={(event) =>
                setGraceSeconds(Number(event.target.value) || 5)
              }
              disabled={!autoSubmitOnLeave}
              aria-invalid={!!state?.fieldErrors?.graceSeconds}
            />
            <FieldDescription>
              How long the student can be away before the exam submits. Default
              10 seconds.
            </FieldDescription>
            <FieldError messages={state?.fieldErrors?.graceSeconds} />
          </Field>

          <Field
            data-invalid={!!state?.fieldErrors?.lookAwayGraceSeconds}
            className="max-w-xs"
          >
            <FieldLabel htmlFor="lookAwayGraceSeconds">
              Look-away countdown (seconds)
            </FieldLabel>
            <Input
              id="lookAwayGraceSeconds"
              type="number"
              min={5}
              max={60}
              value={lookAwayGraceSeconds}
              onChange={(event) =>
                setLookAwayGraceSeconds(Number(event.target.value) || 10)
              }
              disabled={!requireCamera || !requireGazeCheck}
              aria-invalid={!!state?.fieldErrors?.lookAwayGraceSeconds}
            />
            <FieldDescription>
              After the third look-away warning, the voice counts down from this
              value and submits when it reaches zero. Default 10 seconds.
            </FieldDescription>
            <FieldError messages={state?.fieldErrors?.lookAwayGraceSeconds} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Questions</CardTitle>
          <CardDescription>
            Multiple choice. Mark one option as the correct answer. Edit one
            question at a time.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {questionsLocked ? (
            <div className="bg-info/10 text-info flex items-start gap-2 rounded-lg px-4 py-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                Students have already started this exam, so the questions are
                locked to keep their answers and scores accurate.
              </span>
            </div>
          ) : null}

          <fieldset
            disabled={questionsLocked}
            className="flex flex-col gap-5 disabled:opacity-60"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium tabular-nums">
                Question {activeIndex + 1} of {questions.length}
              </span>
              {questions.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeQuestion(activeIndex)}
                  aria-label={`Remove question ${activeIndex + 1}`}
                >
                  <Trash2 className="size-4" />
                  Remove question
                </Button>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Input
                value={question.prompt}
                onChange={(event) =>
                  updateQuestion(activeIndex, {
                    prompt: event.target.value,
                  })
                }
                placeholder="Question prompt"
                aria-label="Question prompt"
              />
              <Input
                type="number"
                min={1}
                max={100}
                value={question.points}
                onChange={(event) =>
                  updateQuestion(activeIndex, {
                    points: Number(event.target.value) || 1,
                  })
                }
                placeholder="Points"
                aria-label="Points"
              />
            </div>

            <div className="flex flex-col gap-2">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={option.isCorrect}
                    onChange={() => markCorrect(activeIndex, optionIndex)}
                    aria-label={`Mark option ${optionIndex + 1} correct`}
                    className="accent-brand size-4"
                  />
                  <Input
                    value={option.label}
                    onChange={(event) =>
                      updateOption(activeIndex, optionIndex, {
                        label: event.target.value,
                      })
                    }
                    placeholder={`Option ${optionIndex + 1}`}
                  />
                  {question.options.length > 2 ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => removeOption(activeIndex, optionIndex)}
                      aria-label="Remove option"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
              ))}

              {question.options.length < 6 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-fit"
                  onClick={() => addOption(activeIndex)}
                >
                  <Plus className="size-4" />
                  Add option
                </Button>
              ) : null}
            </div>
          </fieldset>

          <div className="border-border flex flex-col gap-4 border-t pt-5">
            {questionError ? (
              <FieldDescription className="text-danger">
                {questionError}
              </FieldDescription>
            ) : null}

            <QuestionPager
              total={questions.length}
              current={activeIndex}
              onChange={setActiveIndex}
            />

            <Button
              type="button"
              variant="outline"
              onClick={addQuestion}
              disabled={questionsLocked}
              className="w-fit"
            >
              <Plus className="size-4" />
              Add question
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button type="submit" disabled={pending}>
          {isEdit
            ? pending
              ? "Saving…"
              : "Save changes"
            : pending
              ? "Creating…"
              : "Create exam"}
        </Button>
      </div>
    </form>
  );
}
