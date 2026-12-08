"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "cn";

type PageItem = number | "ellipsis";

export function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index);

  const items: PageItem[] = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);

  if (start > 1) items.push("ellipsis");
  for (let index = start; index <= end; index += 1) items.push(index);
  if (end < total - 2) items.push("ellipsis");
  items.push(total - 1);

  return items;
}

export function QuestionPager({
  total,
  current,
  onChange,
  className,
}: {
  total: number;
  current: number;
  onChange: (index: number) => void;
  className?: string;
}) {
  if (total <= 1) return null;

  return (
    <nav
      aria-label="Question pagination"
      className={cn("flex items-center justify-between gap-3", className)}
    >
      <Button
        type="button"
        variant="outline"
        onClick={() => onChange(current - 1)}
        disabled={current === 0}
      >
        <ChevronLeft data-icon="inline-start" />
        Previous
      </Button>

      <ul className="flex items-center gap-1">
        {getPageItems(current, total).map((item, position) =>
          item === "ellipsis" ? (
            <li
              key={`ellipsis-${position}`}
              aria-hidden
              className="text-muted-foreground px-1 text-sm"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Button
                type="button"
                variant={item === current ? "default" : "ghost"}
                size="icon"
                aria-label={`Go to question ${item + 1}`}
                aria-current={item === current ? "step" : undefined}
                onClick={() => onChange(item)}
                className="tabular-nums"
              >
                {item + 1}
              </Button>
            </li>
          ),
        )}
      </ul>

      <Button
        type="button"
        variant="outline"
        onClick={() => onChange(current + 1)}
        disabled={current >= total - 1}
      >
        Next
        <ChevronRight data-icon="inline-end" />
      </Button>
    </nav>
  );
}
