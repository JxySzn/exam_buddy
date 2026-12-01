import "server-only";

type OtpEntry = {
  code: string;
  expiresAt: number;
};

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

// In-memory store (note: not durable across serverless cold starts / multiple instances)
const otpStore = new Map<string, OtpEntry>();

export function generateOtpCode(): string {
  // 6-digit code
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function setOtp(email: string, code: string) {
  const normalized = email.toLowerCase().trim();
  otpStore.set(normalized, {
    code,
    expiresAt: Date.now() + OTP_TTL_MS,
  });
}

export function verifyOtp(email: string, code: string): { ok: true } | { ok: false; message: string } {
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
  return { ok: true };
}

export function clearOtp(email: string) {
  otpStore.delete(email.toLowerCase().trim());
}
