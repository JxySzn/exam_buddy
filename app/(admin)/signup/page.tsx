import type { Metadata } from "next";

import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create your account — exam_buddy",
  description: "Create your exam_buddy account to start managing your work.",
};

export default function SignupPage() {
  return <SignupForm />;
}
