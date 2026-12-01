import { Suspense } from "react";
import type { Metadata } from "next";

import { SigninForm } from "./signin-form";

export const metadata: Metadata = {
  title: "Sign in — exam_buddy",
  description: "Sign in to your exam_buddy account.",
};

async function SigninFormWithParams({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;

  return <SigninForm next={nextPath} />;
}

export default function SigninPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-background" />}>
      <SigninFormWithParams searchParams={searchParams} />
    </Suspense>
  );
}
