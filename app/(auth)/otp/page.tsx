import type { Metadata } from "next";
import { Suspense } from "react";

import { OtpVerifyForm } from "./otp-verify-form";

export const metadata: Metadata = {
  title: "Enter code — exam_buddy",
  description: "Enter the 6-digit verification code sent to your email.",
};

async function OtpVerifyWithParams({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; intent?: string | string[] }>;
}) {
  const { email, intent } = await searchParams;
  const emailValue = typeof email === "string" ? email : "";
  const intentValue = intent === "signup" ? "signup" : "reset";
  return <OtpVerifyForm email={emailValue} intent={intentValue} />;
}

export default function OtpPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; intent?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-background" />}>
      <OtpVerifyWithParams searchParams={searchParams} />
    </Suspense>
  );
}
