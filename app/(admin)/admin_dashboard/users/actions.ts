"use server";

import { eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";

import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";

type ActionResult = { ok: true } | { ok: false; error: string };

type BulkDeleteResult =
  | { ok: true; deleted: number }
  | { ok: false; error: string };

async function getAdminCount() {
  const adminRows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "admin"));

  return adminRows.length;
}

export async function updateUserRole(
  userId: string,
  role: "admin" | "student",
): Promise<ActionResult> {
  const admin = await requireAdmin();

  if (role !== "admin" && role !== "student") {
    return { ok: false, error: "Invalid role." };
  }

  const [target] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!target) {
    return { ok: false, error: "User not found." };
  }

  if (target.id === admin.id && role !== "admin") {
    return { ok: false, error: "You can't remove your own admin access." };
  }

  if (target.role === "admin" && role === "student") {
    const adminCount = await getAdminCount();
    if (adminCount <= 1) {
      return { ok: false, error: "At least one admin is required." };
    }
  }

  await db.update(users).set({ role }).where(eq(users.id, userId));
  refresh();

  return { ok: true };
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();

  if (userId === admin.id) {
    return { ok: false, error: "You can't delete your own account." };
  }

  const [target] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!target) {
    return { ok: false, error: "User not found." };
  }

  if (target.role === "admin") {
    const adminCount = await getAdminCount();
    if (adminCount <= 1) {
      return { ok: false, error: "At least one admin is required." };
    }
  }

  await db.delete(users).where(eq(users.id, userId));
  refresh();

  return { ok: true };
}

export async function deleteUsers(
  userIds: string[],
): Promise<BulkDeleteResult> {
  const admin = await requireAdmin();

  const ids = Array.from(
    new Set(
      userIds.filter((id) => typeof id === "string" && id.trim().length > 0),
    ),
  );

  if (ids.length === 0) {
    return { ok: false, error: "No accounts selected." };
  }

  const targets = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(inArray(users.id, ids));

  const deletable = targets.filter((target) => target.id !== admin.id);

  if (deletable.length === 0) {
    return { ok: false, error: "You can't delete your own account." };
  }

  const deletedAdminCount = deletable.filter(
    (target) => target.role === "admin",
  ).length;

  if (deletedAdminCount > 0) {
    const adminCount = await getAdminCount();
    if (adminCount - deletedAdminCount <= 0) {
      return { ok: false, error: "At least one admin is required." };
    }
  }

  const deleteIds = deletable.map((target) => target.id);
  await db.delete(users).where(inArray(users.id, deleteIds));
  refresh();

  return { ok: true, deleted: deleteIds.length };
}
