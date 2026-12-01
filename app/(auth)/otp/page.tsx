import type { Metadata } from "next";

import { OtpForm } from "./otp-form";

export const metadata: Metadata = {
  title: "Verify code — exam_buddy",
  description: "Enter the verification code sent to your email.",
};

export default function OtpPage() {
  return <OtpForm />;
}
