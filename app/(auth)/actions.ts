"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Resend } from "resend";

import { db } from "@/db";
import { users } from "@/db/schema";
import {
  SigninSchema,
  SignupSchema,
  type AuthFormState,
} from "@/lib/auth/definitions";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";
import { generateOtpCode, setOtp, verifyOtp } from "@/lib/auth/otp-store";
import { getHomePath, isPathAllowedForRole } from "@/lib/auth/roles";

function getSafeNextPath(next: FormDataEntryValue | null) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    return null;
  }

  return next;
}

function getRedirectPath(role: "admin" | "student", next?: FormDataEntryValue | null) {
  const safeNext = getSafeNextPath(next ?? null);
  if (safeNext && isPathAllowedForRole(safeNext, role)) {
    return safeNext;
  }

  return getHomePath(role);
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
  return {
    success: "Account created. Welcome to exam_buddy!",
    redirectTo: getRedirectPath(insertedUser.role, formData.get("next")),
  };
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
  return {
    success: "Signed in successfully.",
    redirectTo: getRedirectPath(user.role, formData.get("next")),
  };
}

export async function signout() {
  await deleteSession();
  redirect("/signin");
}

// --- OTP (Resend) ---
export type OtpState = {
  error?: string;
  success?: string;
  sent?: boolean;
} | undefined;

export async function sendOtpAction(
  _state: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address." };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { error: "RESEND_API_KEY is not configured on the server." };
  }

  const code = generateOtpCode();
  setOtp(email, code);

  try {
    const resend = new Resend(apiKey);
    const from = process.env.RESEND_FROM_EMAIL || "support@exambuddy.app";
    const { error } = await resend.emails.send({
      from,
      to: email,
      subject: "Your exam_buddy verification code",
      html: `<p>Your verification code is: <strong>${code}</strong></p><p>This code expires in 10 minutes.</p>`,
    });
    if (error) {
      return { error: error.message || "Failed to send email." };
    }
    return { sent: true, success: "Code sent. Check your email." };
  } catch {
    return { error: "Failed to send verification email. Please try again." };
  }
}

export async function verifyOtpAction(
  _state: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const code = String(formData.get("code") || "").trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address." };
  }
  if (!code || code.length < 4) {
    return { error: "Please enter the verification code." };
  }
  const result = verifyOtp(email, code);
  if (!result.ok) {
    return { error: result.message };
  }
  return { success: "Verified successfully." };
}
