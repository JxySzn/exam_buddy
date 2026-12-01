"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";

import { sendOtpAction, verifyOtpAction, type OtpState } from "@/app/(auth)/actions";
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

export function OtpForm() {
  const [sendState, sendAction, sendPending] = useActionState<OtpState, FormData>(
    sendOtpAction,
    undefined,
  );
  const [verifyState, verifyAction, verifyPending] = useActionState<OtpState, FormData>(
    verifyOtpAction,
    undefined,
  );
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");

  const codeSent = !!sendState?.sent;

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
              Verify your email
            </CardTitle>
            <CardDescription>
              We’ll send a 6-digit code to your email.
            </CardDescription>
          </CardHeader>

          <CardContent className="relative flex flex-col gap-6 px-6">
            {!codeSent ? (
              <form action={sendAction} noValidate className="space-y-4">
                <FieldGroup className="gap-4">
                  <Field>
                    <FieldLabel htmlFor="otp-email">Email</FieldLabel>
                    <Input
                      id="otp-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <Button type="submit" className="w-full" disabled={sendPending}>
                      {sendPending ? "Sending..." : "Send code"}
                    </Button>
                  </Field>
                </FieldGroup>
              </form>
            ) : (
              <form action={verifyAction} noValidate className="space-y-4">
                <input type="hidden" name="email" value={email} />
                <input type="hidden" name="code" value={code} />
                <FieldGroup className="gap-4">
                  <Field>
                    <FieldLabel htmlFor="otp-code">Verification code</FieldLabel>
                    <div className="flex justify-center">
                      <InputOTP
                        maxLength={6}
                        value={code}
                        onChange={setCode}
                        id="otp-code"
                      >
                        <InputOTPGroup>
                          <InputOTPSlot index={0} />
                          <InputOTPSlot index={1} />
                          <InputOTPSlot index={2} />
                          <InputOTPSlot index={3} />
                          <InputOTPSlot index={4} />
                          <InputOTPSlot index={5} />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    <p className="text-muted-foreground text-xs text-center mt-2">
                      Code sent to {email}
                    </p>
                  </Field>
                  <Field>
                    <Button type="submit" className="w-full" disabled={verifyPending || code.length !== 6}>
                      {verifyPending ? "Verifying..." : "Verify code"}
                    </Button>
                  </Field>
                  <Field>
                    <form action={sendAction}>
                      <input type="hidden" name="email" value={email} />
                      <Button
                        type="submit"
                        variant="outline"
                        className="w-full"
                        disabled={sendPending}
                      >
                        {sendPending ? "Resending..." : "Resend code"}
                      </Button>
                    </form>
                  </Field>
                </FieldGroup>
              </form>
            )}

            {sendState?.error && (
              <p role="status" className="text-destructive text-center text-xs">
                {sendState.error}
              </p>
            )}
            {sendState?.message && !sendState?.error && (
              <p role="status" className="text-center text-xs text-green-700 dark:text-green-400">
                {sendState.message}
              </p>
            )}
            {verifyState?.error && (
              <p role="status" className="text-destructive text-center text-xs">
                {verifyState.error}
              </p>
            )}
            {verifyState?.message && !verifyState?.error && (
              <p role="status" className="text-center text-xs text-green-700 dark:text-green-400">
                {verifyState.message}
              </p>
            )}

            <p className="text-muted-foreground text-center text-sm">
              Back to{" "}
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
