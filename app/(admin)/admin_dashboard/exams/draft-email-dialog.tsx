"use client";

import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Mail, Plus, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { MAX_MESSAGES_PER_SEND } from "@/lib/exams/limits";
import { renderExamInviteEmail } from "@/lib/exams/invite-email";

import { sendExamInvitesAction } from "./actions";
import type { AdminExamRow, StudentOption } from "./exams-table";

const emailSchema = z.email();

export function DraftEmailDialog({
  open,
  onOpenChange,
  exams,
  students,
  appOrigin,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exams: AdminExamRow[];
  students: StudentOption[];
  appOrigin: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(90vh,46rem)] flex-col gap-0 overflow-hidden bg-[var(--tf-purple-900)] p-0 text-white ring-white/10 sm:max-w-2xl [&>[data-slot=dialog-close]]:text-white [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
        {open && exams.length > 0 ? (
          <DraftEmailForm
            exams={exams}
            students={students}
            appOrigin={appOrigin}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function DraftEmailForm({
  exams,
  students,
  appOrigin,
  onClose,
}: {
  exams: AdminExamRow[];
  students: StudentOption[];
  appOrigin: string;
  onClose: () => void;
}) {
  const [recipients, setRecipients] = useState<string[]>([]);
  const [studentQuery, setStudentQuery] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, startTransition] = useTransition();

  const recipientSet = useMemo(() => new Set(recipients), [recipients]);
  const totalMessages = exams.length * recipients.length;
  const overLimit = totalMessages > MAX_MESSAGES_PER_SEND;
  const nonLiveExams = exams.filter((exam) => exam.status !== "live");

  const visibleStudents = useMemo(() => {
    const query = studentQuery.trim().toLowerCase();
    if (!query) return students;
    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query),
    );
  }, [students, studentQuery]);

  const preview = useMemo(() => {
    const first = exams[0];
    return renderExamInviteEmail({
      title: first.title,
      subject: first.subject,
      description: first.description,
      durationMinutes: first.durationMinutes,
      questionCount: first.questionCount,
      requireCamera: first.requireCamera,
      autoSubmitOnLeave: first.autoSubmitOnLeave,
      graceSeconds: first.graceSeconds,
      examUrl: `${appOrigin}/exam/${first.id}`,
      message: message.trim() || null,
    }).html;
  }, [exams, appOrigin, message]);

  function toggleRecipient(email: string, checked: boolean) {
    setRecipients((previous) => {
      if (checked) return previous.includes(email) ? previous : [...previous, email];
      return previous.filter((item) => item !== email);
    });
  }

  function addManualEmail() {
    const candidate = manualEmail.trim().toLowerCase();
    if (!candidate) return;

    const result = emailSchema.safeParse(candidate);
    if (!result.success) {
      setManualError("Enter a valid email address.");
      return;
    }

    setManualError(null);
    setManualEmail("");
    toggleRecipient(candidate, true);
  }

  function handleSend() {
    startTransition(async () => {
      const result = await sendExamInvitesAction({
        examIds: exams.map((exam) => exam.id),
        emails: recipients,
        message: message.trim() || undefined,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      if (result.failed > 0) {
        toast.warning(
          `Sent ${result.sent} email${result.sent === 1 ? "" : "s"}, but ${result.failed} could not be delivered.`,
        );
      } else {
        toast.success(
          `Sent ${result.sent} email${result.sent === 1 ? "" : "s"} to ${result.recipients} recipient${result.recipients === 1 ? "" : "s"}.`,
        );
      }
      onClose();
    });
  }

  return (
    <>
      <DialogHeader className="border-b border-white/20 px-6 py-5">
        <DialogTitle className="flex items-center gap-2 text-white">
          <Mail className="size-4" />
          Draft exam email
        </DialogTitle>
        <DialogDescription className="text-white/70">
          Choose who receives{" "}
          {exams.length === 1
            ? `“${exams[0].title}”`
            : `${exams.length} exams`}
          . Each recipient gets one email per exam.
        </DialogDescription>
      </DialogHeader>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-6 px-6 py-5">
          <section className="flex flex-col gap-2">
            <Label className="text-white/70 text-xs font-semibold uppercase">
              Exams
            </Label>
            <div className="flex flex-wrap gap-2">
              {exams.map((exam) => (
                <Badge key={exam.id} variant="secondary">
                  {exam.title}
                </Badge>
              ))}
            </div>
            {nonLiveExams.length > 0 ? (
              <div className="bg-warning/10 text-warning flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {nonLiveExams.length === 1
                    ? `“${nonLiveExams[0].title}” is not live.`
                    : `${nonLiveExams.length} of these exams are not live.`}{" "}
                  Students can only open an exam once it is set to Live.
                </span>
              </div>
            ) : null}
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-white/70 text-xs font-semibold uppercase">
                Registered students
              </Label>
              <span className="text-white/70 text-xs">
                {students.length} total
              </span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/70" />
              <Input
                value={studentQuery}
                onChange={(event) => setStudentQuery(event.target.value)}
                placeholder="Search students by name or email"
                aria-label="Search students"
                autoComplete="off"
                className="pl-9! border-white/30 bg-white/10 text-white placeholder:text-white/60 focus-visible:border-white focus-visible:ring-white/30"
              />
            </div>
            {students.length === 0 ? (
              <p className="text-white/70 rounded-lg border border-dashed px-4 py-6 text-center text-sm">
                No student accounts yet. Add addresses below instead.
              </p>
            ) : visibleStudents.length === 0 ? (
              <p className="text-white/70 rounded-lg border border-dashed px-4 py-6 text-center text-sm">
                No students match “{studentQuery.trim()}”.
              </p>
            ) : (
              <ScrollArea className="h-48 rounded-lg border border-white/20">
                <ul className="flex flex-col divide-y divide-white/20">
                  {visibleStudents.map((student) => {
                    const email = student.email.toLowerCase();
                    const checkboxId = `student-${student.id}`;
                    return (
                      <li key={student.id}>
                        <Label
                          htmlFor={checkboxId}
                          className="hover:bg-white/10 flex cursor-pointer items-center gap-3 px-3 py-2.5 font-normal"
                        >
                          <Checkbox
                            id={checkboxId}
                            checked={recipientSet.has(email)}
                            onCheckedChange={(checked) =>
                              toggleRecipient(email, checked === true)
                            }
                          />
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium">
                              {student.name}
                            </span>
                            <span className="text-white/70 truncate text-xs">
                              {student.email}
                            </span>
                          </span>
                        </Label>
                      </li>
                    );
                  })}
                </ul>
              </ScrollArea>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <Label
              htmlFor="manual-email"
              className="text-white/70 text-xs font-semibold uppercase"
            >
              Other email addresses
            </Label>
            <div className="flex gap-2">
              <Input
                id="manual-email"
                type="email"
                value={manualEmail}
                onChange={(event) => {
                  setManualEmail(event.target.value);
                  if (manualError) setManualError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addManualEmail();
                  }
                }}
                placeholder="name@example.com"
                aria-invalid={!!manualError}
                className="border-white/30 bg-white/10 text-white placeholder:text-white/60 focus-visible:border-white focus-visible:ring-white/30"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addManualEmail}
                disabled={!manualEmail.trim()}
                className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>
            {manualError ? (
              <p className="text-danger text-xs">{manualError}</p>
            ) : null}

            <div className="flex flex-col gap-2">
              <span className="text-white/70 text-xs">
                Recipients ({recipients.length})
              </span>
              {recipients.length === 0 ? (
                <p className="text-white/70 text-sm">
                  No recipients yet. Pick students above or add an address.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recipients.map((email) => (
                    <Badge
                      key={email}
                      variant="outline"
                      className="gap-1 border-white/30 py-1 pr-1 pl-2.5 text-white"
                    >
                      {email}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => toggleRecipient(email, false)}
                        aria-label={`Remove ${email}`}
                        className="rounded-full text-white hover:bg-white/10 hover:text-white"
                      >
                        <X />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <Label
              htmlFor="exam-message"
              className="text-white/70 text-xs font-semibold uppercase"
            >
              Personal note (optional)
            </Label>
            <Textarea
              id="exam-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Good luck. Reach out if the camera gives you trouble."
              rows={3}
              maxLength={1000}
              className="border-white/30 bg-white/10 text-white placeholder:text-white/60 focus-visible:border-white focus-visible:ring-white/30"
            />
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-white/70 text-xs font-semibold uppercase">
                Preview
              </Label>
              {exams.length > 1 ? (
                <span className="text-white/70 text-xs">
                  Showing “{exams[0].title}”
                </span>
              ) : null}
            </div>
            <iframe
              title="Email preview"
              srcDoc={preview}
              sandbox=""
              className="border-border bg-muted h-[460px] w-full rounded-lg border"
            />
          </section>
        </div>
      </ScrollArea>

      <DialogFooter className="mx-0 mb-0 flex-col gap-2 rounded-b-xl border-t border-white/20 bg-black/15 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-white/70 text-xs">
          {overLimit ? (
            <span className="text-danger">
              {totalMessages} emails is over the limit of {MAX_MESSAGES_PER_SEND}. Remove recipients or exams.
            </span>
          ) : (
            <span>
              {totalMessages} email{totalMessages === 1 ? "" : "s"} will be sent
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSending}
            className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={isSending || recipients.length === 0 || overLimit}
            className="bg-white text-[var(--tf-purple-900)] hover:bg-white/90"
          >
            <Send className="size-4" />
            {isSending ? "Sending…" : "Send email"}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
