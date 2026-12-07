import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";

import { CreateExamForm } from "./create-exam-form";

export default function NewExamPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-border flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <span className="bg-border h-4 w-px" />
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex items-center gap-2 text-sm"
        >
          <Link href="/admin_dashboard/exams" className="hover:text-foreground">
            Exams
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium">New exam</span>
        </nav>
        <Link
          href="/admin_dashboard/exams"
          className="text-muted-foreground hover:text-foreground ml-auto inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Create exam</h1>
          <p className="text-muted-foreground text-sm">
            Set the questions and choose how proctoring behaves.
          </p>
        </div>

        <CreateExamForm />
      </main>
    </div>
  );
}
