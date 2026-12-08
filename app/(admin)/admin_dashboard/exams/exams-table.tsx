"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CircleCheck,
  CircleDashed,
  Copy,
  Mail,
  MoreHorizontal,
  Pencil,
  Radio,
  Search,
  Trash2,
  X,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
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
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  createdAt: string;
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

type StatusFilter = "all" | AdminExamRow["status"];
type SortKey = "title" | "createdAt" | "attempts";
type SortDirection = "asc" | "desc";

type SortState = {
  key: SortKey;
  direction: SortDirection;
};

function statusBadgeClassName(status: AdminExamRow["status"]) {
  if (status === "live") return "bg-info/10 text-info";
  if (status === "completed") return "bg-success/10 text-success";
  return "bg-warning/10 text-warning";
}

const STATUS_META = {
  live: { label: "Live", Icon: Radio },
  completed: { label: "Completed", Icon: CircleCheck },
  draft: { label: "Draft", Icon: CircleDashed },
} as const;

function StatusBadge({ status }: { status: AdminExamRow["status"] }) {
  const { label, Icon } = STATUS_META[status];
  return (
    <Badge
      variant="secondary"
      className={`h-6 gap-1.5 px-2.5 font-semibold ${statusBadgeClassName(status)}`}
    >
      <Icon data-icon="inline-start" />
      {label}
    </Badge>
  );
}

function SortableHead({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = !active
    ? ArrowUpDown
    : sort.direction === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <TableHead
      className={className}
      aria-sort={
        active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"
      }
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="text-foreground hover:text-foreground/80 focus-visible:ring-ring/50 -mx-1 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        {label}
        <Icon
          className={
            active
              ? "text-foreground size-3.5"
              : "text-muted-foreground/60 size-3.5"
          }
        />
      </button>
    </TableHead>
  );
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
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortState>({
    key: "createdAt",
    direction: "desc",
  });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [emailOpen, setEmailOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminExamRow | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = exams.filter((exam) => {
      const matchesStatus =
        statusFilter === "all" || exam.status === statusFilter;
      const matchesQuery =
        q.length === 0 ||
        exam.title.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    const direction = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sort.key === "attempts") return (a.attempts - b.attempts) * direction;
      if (sort.key === "createdAt") {
        return (
          (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
          direction
        );
      }
      return (
        a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) *
        direction
      );
    });
  }, [exams, query, statusFilter, sort]);

  // Only count selections that still exist after a delete/refresh.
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

  const visibleIds = filtered.map((exam) => exam.id);
  const selectedVisibleCount = visibleIds.filter((id) =>
    selectedIds.has(id),
  ).length;
  const allVisibleSelected =
    visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  function toggleOne(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const id of visibleIds) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function toggleSort(key: SortKey) {
    setSort((current) => {
      if (current.key === key) {
        return {
          key,
          direction: current.direction === "asc" ? "desc" : "asc",
        };
      }
      return { key, direction: key === "title" ? "asc" : "desc" };
    });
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
      {/* Label for the table, styled after the reference dashboard. */}
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">All exams</h2>
        <p className="text-muted-foreground text-sm">
          {filtered.length === total
            ? total === 1
              ? "View and manage the exam in this workspace, including drafts, live and completed."
              : `View and manage all ${total} exams in this workspace, including drafts, live and completed.`
            : `Showing ${filtered.length} of ${total} exam${total === 1 ? "" : "s"}.`}
        </p>
      </div>

      {/* Toolbar: search and filter on the left, bulk actions when needed. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <InputGroup className="h-10 w-full sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              className="h-full"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by exam or subject..."
              aria-label="Search exams"
            />
            {query.length > 0 && (
              <InputGroupAddon align="inline-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X />
                </Button>
              </InputGroupAddon>
            )}
          </InputGroup>

          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as StatusFilter)}
          >
            <SelectTrigger
              size="default"
              className="h-10! w-full text-sm! sm:w-[160px]"
              aria-label="Filter by status"
            >
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="live">Live</SelectItem>
              <SelectItem value="draft">Drafts</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm whitespace-nowrap">
              {selectedIds.size} selected
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-10 px-3.5 text-sm"
              onClick={() => setEmailOpen(true)}
              disabled={isPending}
            >
              <Mail data-icon="inline-start" />
              Draft email
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="h-10 px-3.5 text-sm"
              onClick={() => setBulkDeleteOpen(true)}
              disabled={isPending}
            >
              <Trash2 data-icon="inline-start" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {/* Table in its own card, full-bleed like the reference. */}
      <div className="bg-card overflow-hidden rounded-xl border">
        {filtered.length === 0 ? (
          <Empty className="border-0 py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Search />
              </EmptyMedia>
              <EmptyTitle>No exams found</EmptyTitle>
              <EmptyDescription>
                Try a different search term or status filter.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader className="bg-muted [&_tr]:border-b">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 px-4">
                  <Checkbox
                    aria-label="Select all visible exams"
                    checked={
                      allVisibleSelected
                        ? true
                        : someVisibleSelected
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={(checked) => toggleAll(checked === true)}
                  />
                </TableHead>
                <SortableHead
                  label="Exam"
                  sortKey="title"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <SortableHead
                  label="Created"
                  sortKey="createdAt"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <TableHead className="px-4 text-[13px] font-semibold">
                  Proctoring
                </TableHead>
                <SortableHead
                  label="Attempts"
                  sortKey="attempts"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <TableHead className="px-4 text-[13px] font-semibold">
                  Status
                </TableHead>
                <TableHead className="w-12 px-4 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((exam) => (
                <TableRow
                  key={exam.id}
                  className="hover:bg-muted/40"
                  data-state={selectedIds.has(exam.id) ? "selected" : undefined}
                >
                  <TableCell className="px-4 py-3">
                    <Checkbox
                      aria-label={`Select ${exam.title}`}
                      checked={selectedIds.has(exam.id)}
                      onCheckedChange={(checked) =>
                        toggleOne(exam.id, checked === true)
                      }
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">{exam.title}</span>
                      <span className="text-muted-foreground truncate text-xs">
                        {exam.subject}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground px-4 py-3">
                    {exam.createdLabel}
                  </TableCell>
                  <TableCell className="text-muted-foreground px-4 py-3 text-xs">
                    {exam.proctoring}
                  </TableCell>
                  <TableCell className="px-4 py-3 tabular-nums">
                    {exam.attempts}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <StatusBadge status={exam.status} />
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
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
        )}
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
