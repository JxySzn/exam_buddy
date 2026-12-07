import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

import { CreateExamForm } from "./create-exam-form";

export default function NewExamPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Create exam</h1>
          <p className="text-muted-foreground text-sm">
            Set the questions and choose how proctoring behaves.
          </p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin_dashboard/exams">
            <ArrowLeft className="size-4" />
            Back to exams
          </Link>
        </Button>
      </div>

      <CreateExamForm />
    </div>
  );
}
