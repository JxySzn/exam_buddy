import "server-only";

export type OtpIntent = "signup" | "reset";

export type PendingSignup = {
  name: string;
  passwordHash: string;
};

export type OtpEntry = {
  code: string;
  expiresAt: number;
  intent: OtpIntent;
  signup?: PendingSignup;
};

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

// In-memory store (note: not durable across serverless cold starts / multiple instances)
const otpStore = new Map<string, OtpEntry>();

export function generateOtpCode(): string {
  // 6-digit code
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function setOtp(
  email: string,
  code: string,
  options?: { intent?: OtpIntent; signup?: PendingSignup },
) {
  const normalized = email.toLowerCase().trim();
  const existing = otpStore.get(normalized);
  const intent = options?.intent ?? existing?.intent ?? "reset";
  // Keep pending signup data when resending a signup code, unless new data is given.
  const signup = options?.signup ?? (intent === "signup" ? existing?.signup : undefined);

  otpStore.set(normalized, {
    code,
    expiresAt: Date.now() + OTP_TTL_MS,
    intent,
    signup,
  });
}

export function verifyOtp(
  email: string,
  code: string,
): { ok: true; entry: OtpEntry } | { ok: false; message: string } {
  const normalized = email.toLowerCase().trim();
  const entry = otpStore.get(normalized);
  if (!entry) {
    return { ok: false, message: "No code found. Please request a new one." };
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(normalized);
    return { ok: false, message: "Code expired. Please request a new one." };
  }
  if (entry.code !== code.trim()) {
    return { ok: false, message: "Invalid code. Please try again." };
  }
  otpStore.delete(normalized);
  return { ok: true, entry };
}

export function clearOtp(email: string) {
  otpStore.delete(email.toLowerCase().trim());
}
