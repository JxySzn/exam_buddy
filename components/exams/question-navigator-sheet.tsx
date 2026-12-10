"use client";

import { LayoutGrid } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "cn";

export function QuestionNavigatorSheet({
  answered,
  currentIndex,
  onSelect,
  open,
  onOpenChange,
  disabled,
  size = "sm",
}: {
  answered: boolean[];
  currentIndex: number;
  onSelect: (index: number) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
  size?: "sm" | "default";
}) {
  const total = answered.length;
  const answeredCount = answered.filter(Boolean).length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" size={size} disabled={disabled}>
          <LayoutGrid data-icon="inline-start" />
          Questions
          <span className="text-muted-foreground tabular-nums">
            {answeredCount}/{total}
          </span>
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b p-5">
          <SheetTitle className="text-base">All questions</SheetTitle>
          <SheetDescription>
            {answeredCount} of {total} answered. Select a number to jump to
            that question.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5">
          <ol className="grid grid-cols-5 gap-2">
            {answered.map((isAnswered, index) => {
              const isCurrent = index === currentIndex;
              return (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => onSelect(index)}
                    aria-label={`Question ${index + 1}, ${isAnswered ? "answered" : "not answered"}`}
                    aria-current={isCurrent ? "step" : undefined}
                    className={cn(
                      "flex h-11 w-full items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      isAnswered
                        ? "border-success bg-success text-white hover:bg-success/90"
                        : "border-border bg-card text-foreground hover:bg-muted",
                      isCurrent &&
                        "ring-2 ring-brand ring-offset-2 ring-offset-background",
                    )}
                  >
                    {index + 1}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="text-muted-foreground flex items-center gap-5 border-t p-5 text-xs">
          <span className="flex items-center gap-2">
            <span className="border-success bg-success size-3 rounded-sm border" />
            Answered
          </span>
          <span className="flex items-center gap-2">
            <span className="border-border bg-card size-3 rounded-sm border" />
            Unanswered
          </span>
        </div>
      </SheetContent>
    </Sheet>
  );
}
