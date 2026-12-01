"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff, GraduationCap } from "lucide-react";

import { cn } from "cn";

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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type FieldName = "name" | "email" | "password";
type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

const emptyValues: FormValues = { name: "", email: "", password: "" };

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.name.trim()) {
    errors.name = "Please enter your full name.";
  }

  if (!values.email.trim()) {
    errors.email = "Please enter your work email.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Please enter a password.";
  } else if (values.password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  return errors;
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.82-.07-1.6-.21-2.36H12v4.47h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.73Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.25a7.2 7.2 0 0 1 0-4.5v-3.1H1.3a12 12 0 0 0 0 10.7l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.96 1.3 15.24 0 12 0A12 12 0 0 0 1.3 6.65l3.98 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.55v-2.13c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.41-1.27.74-1.56-2.57-.29-5.27-1.29-5.27-5.72 0-1.27.45-2.3 1.19-3.11-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.11 0 4.44-2.7 5.42-5.28 5.71.42.36.79 1.07.79 2.16v3.2c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export function SignupForm() {
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const setValue = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    if (submitted) {
      setSubmitted(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitted(Object.keys(nextErrors).length === 0);
  };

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
              Create your account
            </CardTitle>
            <CardDescription>
              Start managing your work in a few seconds.
            </CardDescription>
          </CardHeader>

          <CardContent className="relative flex flex-col gap-6 px-6">
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" className="gap-2">
                <GoogleIcon />
                Google
              </Button>
              <Button type="button" variant="outline" className="gap-2">
                <GitHubIcon />
                GitHub
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="from-transparent to-foreground/15 dark:to-foreground/20 h-px flex-1 bg-linear-to-r"
              />
              <span className="text-muted-foreground shrink-0 text-xs">
                or sign up with
              </span>
              <span
                aria-hidden="true"
                className="from-transparent to-foreground/15 dark:to-foreground/20 h-px flex-1 bg-linear-to-l"
              />
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <FieldGroup className="gap-4">
                <Field data-invalid={!!errors.name}>
                  <FieldLabel htmlFor="name">Full name</FieldLabel>
                  <Input
                    id="name"
                    name="name"
                    autoComplete="name"
                    placeholder="Ada Lovelace"
                    value={values.name}
                    onChange={(event) => setValue("name", event.target.value)}
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? "name-error" : undefined}
                  />
                  <FieldError
                    id="name-error"
                    className="text-xs"
                    errors={errors.name ? [{ message: errors.name }] : undefined}
                  />
                </Field>

                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="email">Work email</FieldLabel>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={values.email}
                    onChange={(event) => setValue("email", event.target.value)}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                  />
                  <FieldError
                    id="email-error"
                    className="text-xs"
                    errors={errors.email ? [{ message: errors.email }] : undefined}
                  />
                </Field>

                <Field data-invalid={!!errors.password}>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Enter your password"
                      value={values.password}
                      onChange={(event) =>
                        setValue("password", event.target.value)
                      }
                      aria-invalid={!!errors.password}
                      aria-describedby={cn(
                        "password-description",
                        errors.password && "password-error"
                      )}
                      className="pr-11"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 h-full w-11 rounded-l-none hover:bg-transparent dark:hover:bg-transparent"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" />
                      ) : (
                        <Eye aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                  <FieldDescription
                    id="password-description"
                    className="text-xs"
                  >
                    At least 8 characters.
                  </FieldDescription>
                  <FieldError
                    id="password-error"
                    className="text-xs"
                    errors={
                      errors.password ? [{ message: errors.password }] : undefined
                    }
                  />
                </Field>

                <Field>
                  <Button type="submit" className="w-full">
                    Create account
                  </Button>
                </Field>
              </FieldGroup>
            </form>

            {submitted && (
              <p role="status" className="text-brand text-center text-xs">
                Looks good — signup isn&apos;t connected to a backend yet.
              </p>
            )}

            <p className="text-muted-foreground text-center text-sm">
              Already have an account?{" "}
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
