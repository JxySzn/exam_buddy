import type { ReactNode } from "react";

import { DesktopOnlyGate } from "@/components/exams/desktop-only-gate";

export default function ExamLayout({ children }: { children: ReactNode }) {
  return <DesktopOnlyGate>{children}</DesktopOnlyGate>;
}
