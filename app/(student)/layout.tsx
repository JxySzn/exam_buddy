import { Suspense, type ReactNode } from "react";

import { requireStudent } from "@/lib/auth/dal";

async function StudentGate({ children }: { children: ReactNode }) {
  await requireStudent();
  return <>{children}</>;
}

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-svh items-center justify-center text-muted-foreground">Loading...</div>}>
      <StudentGate>{children}</StudentGate>
    </Suspense>
  );
}
