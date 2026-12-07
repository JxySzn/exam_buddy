"use client";

import { useActionState } from "react";
import Link from "next/link";

import { submitExamLoginAction } from "./actions";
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ExamLogin({
  examId,
  examTitle,
  examSubject,
}: {
  examId: string;
  examTitle: string;
  examSubject: string;
}) {
  const [state, action, pending] = useActionState(
    submitExamLoginAction.bind(null, examId),
    undefined,
  );

  return (
    <Card>
      <CardHeader>
        <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          {examSubject}
        </p>
        <CardTitle className="text-2xl">{examTitle}</CardTitle>
        <CardDescription>
          Enter your details to continue to the exam rules.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} noValidate className="space-y-4">
          <FieldGroup className="gap-4">
            <Field data-invalid={!!state?.fieldErrors?.name}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                placeholder="Jane Doe"
                aria-invalid={!!state?.fieldErrors?.name}
              />
              <FieldError>{state?.fieldErrors?.name?.[0]}</FieldError>
            </Field>

            <Field data-invalid={!!state?.fieldErrors?.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                aria-invalid={!!state?.fieldErrors?.email}
              />
              <FieldError>{state?.fieldErrors?.email?.[0]}</FieldError>
            </Field>

            <FieldError>{state?.error}</FieldError>

            <Field>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Checking..." : "Continue"}
              </Button>
            </Field>
          </FieldGroup>
        </form>

        <p className="text-muted-foreground mt-6 text-center text-sm">
          Have a student account?{" "}
          <Link
            href={`/signin?next=${encodeURIComponent(`/exam/${examId}`)}`}
            className="text-foreground font-semibold hover:underline"
          >
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
