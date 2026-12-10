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
import {
  clearOtp,
  generateOtpCode,
  setOtp,
  verifyOtp,
} from "@/lib/auth/otp-store";
import { getHomePath, isPathAllowedForRole } from "@/lib/auth/roles";

function getSafeNextPath(next: FormDataEntryValue | null) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    return null;
  }

  // The student dashboard route was deleted; stale ?next= bookmarks to it
  // must fall back to the role home instead of landing on a 404.
  if (next === "/student_dashboard" || next.startsWith("/student_dashboard/")) {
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

async function sendVerificationEmail(
  email: string,
  code: string,
): Promise<{ error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { error: "RESEND_API_KEY is not configured on the server." };
  }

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
    return {};
  } catch {
    return { error: "Failed to send verification email. Please try again." };
  }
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

  // Defer account creation until the email is verified via OTP.
  const code = generateOtpCode();
  setOtp(normalizedEmail, code, {
    intent: "signup",
    signup: { name, passwordHash },
  });

  const sendResult = await sendVerificationEmail(normalizedEmail, code);
  if (sendResult.error) {
    clearOtp(normalizedEmail);
    return { message: sendResult.error };
  }

  const params = new URLSearchParams({
    email: normalizedEmail,
    intent: "signup",
  });

  return {
    success: "We sent a verification code to your email.",
    redirectTo: `/otp?${params.toString()}`,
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

  if (!user || !user.passwordHash) {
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
  redirectTo?: string;
} | undefined;

export async function sendOtpAction(
  _state: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address." };
  }

  const intent = formData.get("intent") === "signup" ? "signup" : "reset";
  const code = generateOtpCode();
  setOtp(email, code, { intent });

  const sendResult = await sendVerificationEmail(email, code);
  if (sendResult.error) {
    return { error: sendResult.error };
  }

  return { sent: true, success: "Code sent. Check your email." };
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

  if (result.entry.intent === "signup") {
    const pendingSignup = result.entry.signup;
    if (!pendingSignup) {
      return {
        error: "Your signup session expired. Please sign up again.",
      };
    }

    let insertedUser: { id: string; role: "admin" | "student" } | undefined;
    try {
      [insertedUser] = await db
        .insert(users)
        .values({
          name: pendingSignup.name,
          email,
          passwordHash: pendingSignup.passwordHash,
          role: "student",
        })
        .returning({
          id: users.id,
          role: users.role,
        });
    } catch {
      return {
        error: "Could not create your account. Please try again.",
      };
    }

    if (!insertedUser) {
      return {
        error: "Could not create your account. Please try again.",
      };
    }

    await createSession(insertedUser.id, insertedUser.role);
    return {
      success: "Account created. Welcome to exam_buddy!",
      redirectTo: getHomePath(insertedUser.role),
    };
  }

  return { success: "Verified successfully." };
}
