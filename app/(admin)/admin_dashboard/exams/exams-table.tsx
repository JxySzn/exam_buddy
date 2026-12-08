"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Copy, Mail, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { deleteExamAction, deleteExamsAction } from "./actions";
import { DraftEmailDialog } from "./draft-email-dialog";

export type AdminExamRow = {
  id: string;
  title: string;
  subject: string;
  description: string | null;
  durationMinutes: number;
  requireCamera: boolean;
  autoSubmitOnLeave: boolean;
  graceSeconds: number;
  status: "draft" | "live" | "completed";
  createdLabel: string;
  proctoring: string;
  attempts: number;
  questionCount: number;
  totalPoints: number;
};

export type StudentOption = {
  id: string;
  name: string;
  email: string;
};

function statusClassName(status: string) {
  if (status === "live") return "bg-info/10 text-info";
  if (status === "completed") return "bg-success/10 text-success";
  return "bg-warning/10 text-warning";
}

function statusLabel(status: string) {
  if (status === "live") return "Live";
  if (status === "completed") return "Completed";
  return "Draft";
}

export function ExamsTable({
  exams,
  students,
  appOrigin,
  total,
}: {
  exams: AdminExamRow[];
  students: StudentOption[];
  appOrigin: string;
  total: number;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [emailOpen, setEmailOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminExamRow | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const existingIds = useMemo(
    () => new Set(exams.map((exam) => exam.id)),
    [exams],
  );
  const selectedIds = useMemo(
    () => new Set(Array.from(selected).filter((id) => existingIds.has(id))),
    [selected, existingIds],
  );
  const selectedExams = useMemo(
    () => exams.filter((exam) => selectedIds.has(exam.id)),
    [exams, selectedIds],
  );

  const allSelected = exams.length > 0 && selectedIds.size === exams.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  function toggleOne(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(exams.map((exam) => exam.id)) : new Set());
  }

  function clearSelection(ids: string[]) {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const id of ids) next.delete(id);
      return next;
    });
  }

  function handleDelete() {
    const target = deleteTarget;
    if (!target) return;

    startTransition(async () => {
      const result = await deleteExamAction(target.id);
      if (result.ok) {
        toast.success(`“${target.title}” was deleted.`);
        clearSelection([target.id]);
      } else {
        toast.error(result.error);
      }
      setDeleteTarget(null);
    });
  }

  function handleBulkDelete() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      setBulkDeleteOpen(false);
      return;
    }

    startTransition(async () => {
      const result = await deleteExamsAction(ids);
      if (result.ok) {
        toast.success(
          result.deleted === 1
            ? "1 exam was deleted."
            : `${result.deleted} exams were deleted.`,
        );
        setSelected(new Set());
      } else {
        toast.error(result.error);
      }
      setBulkDeleteOpen(false);
    });
  }

  async function copyExamLink(exam: AdminExamRow) {
    try {
      await navigator.clipboard.writeText(`${appOrigin}/exam/${exam.id}`);
      toast.success("Exam link copied.");
    } catch {
      toast.error("Could not copy the exam link.");
    }
  }

  const deleteAttempts = deleteTarget?.attempts ?? 0;
  const bulkAttempts = selectedExams.reduce(
    (sum, exam) => sum + exam.attempts,
    0,
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Header: title + description, above everything */}
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-base leading-snug font-medium">
          All exams
        </h2>
        <p className="text-muted-foreground text-sm">
          {total} exam{total === 1 ? "" : "s"} in this workspace.
        </p>
      </div>

      {/* Toolbar bar: actions above the table */}
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-2">
        <span
          className={`px-1 text-sm ${selectedIds.size > 0 ? "text-foreground font-medium" : "text-muted-foreground"}`}
        >
          {selectedIds.size > 0
            ? `${selectedIds.size} selected`
            : "Select exams to email or delete them"}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEmailOpen(true)}
            disabled={isPending || selectedIds.size === 0}
          >
            <Mail data-icon="inline-start" />
            Draft email
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setBulkDeleteOpen(true)}
            disabled={isPending || selectedIds.size === 0}
          >
            <Trash2 data-icon="inline-start" />
            Delete{selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
          </Button>
        </div>
      </div>

      {/* Table in its own container */}
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all exams"
                  checked={
                    allSelected ? true : someSelected ? "indeterminate" : false
                  }
                  onCheckedChange={(checked) => toggleAll(checked === true)}
                />
              </TableHead>
              <TableHead>Exam</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Proctoring</TableHead>
              <TableHead className="text-right">Attempts</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {exams.map((exam) => (
              <TableRow
                key={exam.id}
                data-state={selectedIds.has(exam.id) ? "selected" : undefined}
              >
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${exam.title}`}
                    checked={selectedIds.has(exam.id)}
                    onCheckedChange={(checked) =>
                      toggleOne(exam.id, checked === true)
                    }
                  />
                </TableCell>
                <TableCell>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-medium">{exam.title}</span>
                    <span className="text-muted-foreground truncate text-xs">
                      {exam.subject}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {exam.createdLabel}
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {exam.proctoring}
                </TableCell>
                <TableCell className="text-right">{exam.attempts}</TableCell>
                <TableCell>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName(exam.status)}`}
                  >
                    {statusLabel(exam.status)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Open actions for ${exam.title}`}
                      >
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem asChild>
                        <Link href={`/admin_dashboard/exams/${exam.id}/edit`}>
                          <Pencil />
                          Edit exam
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => copyExamLink(exam)}>
                        <Copy />
                        Copy link
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={isPending}
                        onSelect={() => setDeleteTarget(exam)}
                      >
                        <Trash2 />
                        Delete exam
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <DraftEmailDialog
        open={emailOpen}
        onOpenChange={setEmailOpen}
        exams={selectedExams}
        students={students}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete exam?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes “{deleteTarget?.title}” along with its
              questions
              {deleteAttempts > 0
                ? ` and ${deleteAttempts} student ${deleteAttempts === 1 ? "attempt" : "attempts"} with their answers`
                : ""}
              . This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
            >
              {isPending ? "Deleting..." : "Delete exam"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size}{" "}
              {selectedIds.size === 1 ? "exam" : "exams"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the selected{" "}
              {selectedIds.size === 1 ? "exam" : "exams"} along with their
              questions
              {bulkAttempts > 0
                ? ` and ${bulkAttempts} student ${bulkAttempts === 1 ? "attempt" : "attempts"} with their answers`
                : ""}
              . This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                handleBulkDelete();
              }}
            >
              {isPending
                ? "Deleting..."
                : `Delete ${selectedIds.size} ${selectedIds.size === 1 ? "exam" : "exams"}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
