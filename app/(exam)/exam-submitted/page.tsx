import { CheckCircle2 } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { CloseWindowButton } from "./close-window-button";

export default function ExamSubmittedPage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="text-success size-5" />
            Exam submitted
          </CardTitle>
          <CardDescription>
            Your answers have been saved and you have been signed out. You can
            close this window now.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CloseWindowButton />
        </CardContent>
      </Card>
    </div>
  );
}
