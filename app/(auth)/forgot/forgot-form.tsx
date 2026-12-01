"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";

import { sendOtpAction, type OtpState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ForgotForm() {
  const router = useRouter();
  const [sendState, sendAction, sendPending] = useActionState<OtpState, FormData>(
    sendOtpAction,
    undefined,
  );

  useEffect(() => {
    if (sendState?.sent) {
      const form = document.getElementById("forgot-form") as HTMLFormElement | null;
      const emailInput = form?.querySelector<HTMLInputElement>('input[name="email"]');
      const email = emailInput?.value || "";
      if (email) {
        router.push(`/otp?email=${encodeURIComponent(email)}`);
      }
    }
  }, [sendState?.sent, router]);

  return (
    <div className="signup-page bg-background relative isolate flex min-h-screen flex-col overflow-hidden text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-1 overflow-hidden bg-neutral-100 dark:bg-neutral-950"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          src="/auth/video-1.webm"
          className="size-full object-cover dark:hidden"
        />
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          src="/auth/video-1-dark.webm"
          className="hidden size-full object-cover dark:block"
        />
      </div>

      <Link
        href="/"
        className="absolute top-6 left-4 z-2 flex items-center gap-2.5 sm:top-8 sm:left-6 lg:left-8"
      >
        <span className="bg-foreground text-background flex size-8.5 items-center justify-center rounded-full">
          <GraduationCap aria-hidden="true" className="size-5" />
        </span>
        <span className="text-xl font-bold tracking-tight">exam_buddy</span>
      </Link>

      <div className="relative z-1 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <Card className="signup-page__card relative w-full max-w-md gap-6 py-6 ring-0 [--card-spacing:--spacing(6)]">
          <div
            aria-hidden="true"
            className="signup-page__card-highlight pointer-events-none absolute inset-0 rounded-[inherit]"
          />
          <div
            aria-hidden="true"
            className="signup-page__card-border pointer-events-none absolute inset-0 rounded-[inherit]"
          />

          <CardHeader className="relative justify-center gap-2 px-6 text-center">
            <CardTitle className="text-3xl font-bold tracking-tight">
              Forgot password
            </CardTitle>
            <CardDescription>
              Enter your email and we’ll send you a verification code.
            </CardDescription>
          </CardHeader>

          <CardContent className="relative flex flex-col gap-6 px-6">
            <form id="forgot-form" action={sendAction} noValidate className="space-y-4">
              <FieldGroup className="gap-4">
                <Field>
                  <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
                  <Input
                    id="forgot-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                  />
                </Field>
                <Field>
                  <Button type="submit" className="w-full" disabled={sendPending}>
                    {sendPending ? "Sending..." : "Send code"}
                  </Button>
                </Field>
              </FieldGroup>
            </form>

            {sendState?.error && (
              <p role="status" className="text-destructive text-center text-xs">
                {sendState.error}
              </p>
            )}

            <p className="text-muted-foreground text-center text-sm">
              Remembered your password?{" "}
              <Link
                href="/signin"
                className="text-foreground font-semibold hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
