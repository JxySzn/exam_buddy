"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { users } from "@/db/schema";
import {
  SigninSchema,
  SignupSchema,
  type AuthFormState,
} from "@/lib/auth/definitions";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";

function getSafeNextPath(next: FormDataEntryValue | null) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    return null;
  }

  return next;
}

function redirectByRole(role: "admin" | "student", next?: FormDataEntryValue | null) {
  const safeNext = getSafeNextPath(next ?? null);
  if (safeNext) {
    redirect(safeNext);
  }

  if (role === "admin") {
    redirect("/admin_dashboard");
  }

  redirect("/exams");
}

export async function signup(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const validatedFields = SignupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name, email, password } = validatedFields.data;
  const normalizedEmail = email.toLowerCase();

  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingUser) {
    return {
      errors: {
        email: ["An account with this email already exists."],
      },
    };
  }

  const passwordHash = await hashPassword(password);

  let insertedUser: { id: string; role: "admin" | "student" } | undefined;
  try {
    [insertedUser] = await db
      .insert(users)
      .values({
        name,
        email: normalizedEmail,
        passwordHash,
        role: "student",
      })
      .returning({
        id: users.id,
        role: users.role,
      });
  } catch {
    return {
      message: "Could not create your account. Please try again.",
    };
  }

  if (!insertedUser) {
    return {
      message: "Could not create your account. Please try again.",
    };
  }

  await createSession(insertedUser.id, insertedUser.role);
  redirectByRole(insertedUser.role, formData.get("next"));
}

export async function signin(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const validatedFields = SigninSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { email, password } = validatedFields.data;
  const normalizedEmail = email.toLowerCase();

  const [user] = await db
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
      role: users.role,
    })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!user) {
    return {
      message: "Invalid email or password.",
    };
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    return {
      message: "Invalid email or password.",
    };
  }

  await createSession(user.id, user.role);
  redirectByRole(user.role, formData.get("next"));
}

export async function signout() {
  await deleteSession();
  redirect("/signin");
}
