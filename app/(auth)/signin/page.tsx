import type { Metadata } from "next";

import { SigninForm } from "./signin-form";

export const metadata: Metadata = {
  title: "Sign in — exam_buddy",
  description: "Sign in to your exam_buddy account.",
};

export default function SigninPage() {
  return <SigninForm />;
}
