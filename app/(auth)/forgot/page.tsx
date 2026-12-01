import type { Metadata } from "next";

import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = {
  title: "Forgot password — exam_buddy",
  description: "Enter your email to receive a verification code.",
};

export default function ForgotPage() {
  return <ForgotForm />;
}
