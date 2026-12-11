"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MoreHorizontal,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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

import { deleteResultAction, deleteResultsAction } from "./actions";

export type AdminResultRow = {
  id: string;
  studentName: string;
  studentEmail: string;
  examId: string;
  examTitle: string;
  submittedAt: string;
  dateLabel: string;
  score: number;
  totalPoints: number;
  percent: number | null;
};

export type ResultExamOption = {
  id: string;
  title: string;
};

type SortKey = "name" | "email" | "exam" | "date" | "score";
type SortDirection = "asc" | "desc";

type SortState = {
  key: SortKey;
  direction: SortDirection;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function scoreBadgeClassName(percent: number | null) {
  if (percent === null) return "bg-muted text-muted-foreground";
  if (percent >= 80) return "bg-success/10 text-success";
  if (percent >= 50) return "bg-warning/10 text-warning";
  return "bg-destructive/10 text-destructive";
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

export function ResultsTable({
  rows,
  exams,
}: {
  rows: AdminResultRow[];
  exams: ResultExamOption[];
}) {
  const [query, setQuery] = useState("");
  const [examFilter, setExamFilter] = useState("all");
  const [sort, setSort] = useState<SortState>({
    key: "date",
    direction: "desc",
  });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<AdminResultRow | null>(
    null,
  );
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matching = rows.filter((row) => {
      const matchesExam = examFilter === "all" || row.examId === examFilter;
      const matchesQuery =
        q.length === 0 ||
        row.studentName.toLowerCase().includes(q) ||
        row.studentEmail.toLowerCase().includes(q);
      return matchesExam && matchesQuery;
    });

    const direction = sort.direction === "asc" ? 1 : -1;
    return [...matching].sort((a, b) => {
      switch (sort.key) {
        case "name":
          return (
            a.studentName.localeCompare(b.studentName, undefined, {
              sensitivity: "base",
            }) * direction
          );
        case "email":
          return a.studentEmail.localeCompare(b.studentEmail) * direction;
        case "exam":
          return (
            a.examTitle.localeCompare(b.examTitle, undefined, {
              sensitivity: "base",
            }) * direction
          );
        case "score": {
          const aPercent = a.percent ?? -1;
          const bPercent = b.percent ?? -1;
          return (aPercent - bPercent) * direction;
        }
        case "date":
        default:
          return (
            (new Date(a.submittedAt).getTime() -
              new Date(b.submittedAt).getTime()) *
            direction
          );
      }
    });
  }, [rows, query, examFilter, sort]);

  // Only count selections that still exist after a delete/refresh.
  const existingIds = useMemo(
    () => new Set(rows.map((row) => row.id)),
    [rows],
  );
  const selectedIds = useMemo(
    () => new Set(Array.from(selected).filter((id) => existingIds.has(id))),
    [selected, existingIds],
  );

  const visibleIds = filtered.map((row) => row.id);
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
      return {
        key,
        direction: key === "name" || key === "email" || key === "exam" ? "asc" : "desc",
      };
    });
  }

  function handleDelete() {
    const target = deleteTarget;
    if (!target) return;

    startTransition(async () => {
      const result = await deleteResultAction(target.id);
      if (result.ok) {
        toast.success(
          `Deleted ${target.studentName}'s result for ${target.examTitle}.`,
        );
        setSelected((previous) => {
          if (!previous.has(target.id)) return previous;
          const next = new Set(previous);
          next.delete(target.id);
          return next;
        });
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
      const result = await deleteResultsAction(ids);
      if (result.ok) {
        toast.success(
          result.deleted === 1
            ? "1 result was deleted."
            : `${result.deleted} results were deleted.`,
        );
        setSelected(new Set());
      } else {
        toast.error(result.error);
      }
      setBulkDeleteOpen(false);
    });
  }

  const selectedExam =
    examFilter === "all" ? null : exams.find((exam) => exam.id === examFilter);

  const description = selectedExam
    ? `Showing ${filtered.length} result${filtered.length === 1 ? "" : "s"} for ${selectedExam.title}.`
    : filtered.length === rows.length && query.trim().length === 0
      ? rows.length === 1
        ? "View the submitted attempt in this workspace."
        : `View all ${rows.length} submitted attempts across your exams.`
      : `Showing ${filtered.length} of ${rows.length} result${rows.length === 1 ? "" : "s"}.`;

  if (rows.length === 0) {
    return (
      <div className="bg-card overflow-hidden rounded-xl border">
        <Empty className="border-0 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>No results yet</EmptyTitle>
            <EmptyDescription>
              Results appear here once students submit an exam.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Label for the table, matching the exams list. */}
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">All results</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>

      {/* Toolbar: pick an exam, then narrow down by student on the left, bulk actions when needed. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <Select value={examFilter} onValueChange={setExamFilter}>
            <SelectTrigger
              size="default"
              className="h-10! w-full text-sm! sm:w-[240px]"
              aria-label="Filter by exam"
            >
              <SelectValue placeholder="All exams" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All exams</SelectItem>
              {exams.map((exam) => (
                <SelectItem key={exam.id} value={exam.id}>
                  {exam.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <InputGroup className="h-10 w-full sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              className="h-full"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email..."
              aria-label="Search results"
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
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm whitespace-nowrap">
              {selectedIds.size} selected
            </span>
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

      {/* Table in its own card, full-bleed like the exams list. */}
      <div className="bg-card overflow-hidden rounded-xl border">
        {filtered.length === 0 ? (
          <Empty className="border-0 py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Search />
              </EmptyMedia>
              <EmptyTitle>No results found</EmptyTitle>
              <EmptyDescription>
                No students have submitted this exam yet, or nothing matches
                your search.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader className="bg-muted [&_tr]:border-b">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 px-4">
                  <Checkbox
                    aria-label="Select all visible results"
                    disabled={isPending}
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
                  label="Name"
                  sortKey="name"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <SortableHead
                  label="Email"
                  sortKey="email"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <SortableHead
                  label="Exam"
                  sortKey="exam"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <SortableHead
                  label="Date"
                  sortKey="date"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <SortableHead
                  label="Score"
                  sortKey="score"
                  sort={sort}
                  onSort={toggleSort}
                  className="px-4"
                />
                <TableHead className="w-12 px-4 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow
                  key={row.id}
                  className="hover:bg-muted/40"
                  data-state={selectedIds.has(row.id) ? "selected" : undefined}
                >
                  <TableCell className="px-4 py-3">
                    <Checkbox
                      aria-label={`Select ${row.studentName}'s result for ${row.examTitle}`}
                      disabled={isPending}
                      checked={selectedIds.has(row.id)}
                      onCheckedChange={(checked) =>
                        toggleOne(row.id, checked === true)
                      }
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar size="sm">
                        <AvatarFallback>
                          {getInitials(row.studentName)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="max-w-[200px] truncate font-medium">
                        {row.studentName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground px-4 py-3">
                    <span className="block max-w-[240px] truncate">
                      {row.studentEmail}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="block max-w-[220px] truncate">
                      {row.examTitle}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground px-4 py-3 tabular-nums">
                    {row.dateLabel}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-medium">
                        {row.score}
                        <span className="text-muted-foreground">
                          /{row.totalPoints}
                        </span>
                      </span>
                      <Badge
                        variant="secondary"
                        className={`h-6 px-2 font-semibold ${scoreBadgeClassName(row.percent)}`}
                      >
                        {row.percent === null ? "—" : `${row.percent}%`}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Open actions for ${row.studentName}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem
                          variant="destructive"
                          disabled={isPending}
                          onSelect={() => setDeleteTarget(row)}
                        >
                          <Trash2 />
                          Delete result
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

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete result?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes {deleteTarget?.studentName}&rsquo;s
              result for {deleteTarget?.examTitle} (
              {deleteTarget?.score}/{deleteTarget?.totalPoints} on{" "}
              {deleteTarget?.dateLabel}) along with its answers and
              proctoring events. This cannot be undone, and the student will
              be able to take this exam again.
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
              {isPending ? "Deleting..." : "Delete result"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size}{" "}
              {selectedIds.size === 1 ? "result" : "results"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the selected{" "}
              {selectedIds.size === 1 ? "result" : "results"} along with
              their answers and proctoring events. This cannot be undone,
              and the affected students will be able to take their exams
              again.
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
                : `Delete ${selectedIds.size} ${selectedIds.size === 1 ? "result" : "results"}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
