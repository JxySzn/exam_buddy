"use client";

import { useMemo, useState, useTransition } from "react";
import {
  MoreHorizontal,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

import { deleteUser, deleteUsers, updateUserRole } from "./actions";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "student";
  joined: string;
};

type RoleFilter = "all" | "admin" | "student";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function roleBadgeClassName(role: AdminUserRow["role"]) {
  return role === "admin" ? "bg-brand/10 text-brand" : "bg-info/10 text-info";
}

export function UsersTable({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesQuery =
        q.length === 0 ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [users, query, roleFilter]);

  // Only count selections that still exist after a delete/refresh.
  const existingIds = useMemo(
    () => new Set(users.map((user) => user.id)),
    [users],
  );
  const selectedIds = useMemo(
    () => new Set(Array.from(selected).filter((id) => existingIds.has(id))),
    [selected, existingIds],
  );

  const visibleIds = filtered.map((user) => user.id);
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

  function handleRoleChange(user: AdminUserRow, role: AdminUserRow["role"]) {
    startTransition(async () => {
      const result = await updateUserRole(user.id, role);
      if (result.ok) {
        toast.success(
          role === "admin"
            ? `${user.name} is now an admin.`
            : `${user.name} is now a student.`,
        );
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleDelete() {
    const target = deleteTarget;
    if (!target) return;

    startTransition(async () => {
      const result = await deleteUser(target.id);
      if (result.ok) {
        toast.success(`${target.name}'s account was deleted.`);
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
      const result = await deleteUsers(ids);
      if (result.ok) {
        toast.success(
          result.deleted === 1
            ? "1 account was deleted."
            : `${result.deleted} accounts were deleted.`,
        );
        setSelected(new Set());
      } else {
        toast.error(result.error);
      }
      setBulkDeleteOpen(false);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar sits above the table, not inside it. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <InputGroup className="w-full sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              aria-label="Search users"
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
            value={roleFilter}
            onValueChange={(value) => setRoleFilter(value as RoleFilter)}
          >
            <SelectTrigger
              size="default"
              className="w-full sm:w-[150px]"
              aria-label="Filter by role"
            >
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
              <SelectItem value="student">Students</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm whitespace-nowrap">
              {selectedIds.size} selected
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setBulkDeleteOpen(true)}
              disabled={isPending}
            >
              <Trash2 data-icon="inline-start" />
              Delete selected
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>All users</CardTitle>
          <CardDescription>
            {filtered.length} of {users.length}{" "}
            {users.length === 1 ? "account" : "accounts"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {filtered.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Users />
                </EmptyMedia>
                <EmptyTitle>No users found</EmptyTitle>
                <EmptyDescription>
                  {users.length === 0
                    ? "There are no accounts in your workspace yet."
                    : "Try a different search term or role filter."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Select all visible users"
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
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-10 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user) => {
                  const isSelf = user.id === currentUserId;
                  const nextRole: AdminUserRow["role"] =
                    user.role === "admin" ? "student" : "admin";

                  return (
                    <TableRow
                      key={user.id}
                      data-state={
                        selectedIds.has(user.id) ? "selected" : undefined
                      }
                    >
                      <TableCell>
                        <Checkbox
                          aria-label={`Select ${user.name}`}
                          checked={selectedIds.has(user.id)}
                          onCheckedChange={(checked) =>
                            toggleOne(user.id, checked === true)
                          }
                        />
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar size="sm">
                            <AvatarFallback>
                              {getInitials(user.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-medium">
                                {user.name}
                              </span>
                              {isSelf && (
                                <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px] font-medium">
                                  You
                                </span>
                              )}
                            </div>
                            <span className="text-muted-foreground block truncate text-xs">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${roleBadgeClassName(user.role)}`}
                        >
                          {user.role === "admin" ? (
                            <ShieldCheck className="size-3" />
                          ) : (
                            <UserRound className="size-3" />
                          )}
                          {user.role === "admin" ? "Admin" : "Student"}
                        </span>
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {user.joined}
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Open actions for ${user.name}`}
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              disabled={isSelf || isPending}
                              onSelect={() => handleRoleChange(user, nextRole)}
                            >
                              {nextRole === "admin" ? (
                                <ShieldCheck />
                              ) : (
                                <UserRound />
                              )}
                              {nextRole === "admin"
                                ? "Make admin"
                                : "Make student"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={isSelf || isPending}
                              onSelect={() => setDeleteTarget(user)}
                            >
                              <Trash2 />
                              Delete account
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {deleteTarget?.name} (
              {deleteTarget?.email}) and cannot be undone.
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
              {isPending ? "Deleting..." : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size}{" "}
              {selectedIds.size === 1 ? "account" : "accounts"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the selected{" "}
              {selectedIds.size === 1 ? "account" : "accounts"} and cannot be
              undone.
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
                : `Delete ${selectedIds.size} ${selectedIds.size === 1 ? "account" : "accounts"}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
