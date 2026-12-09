"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function CloseWindowButton() {
  const [blocked, setBlocked] = useState(false);

  const handleClose = () => {
    window.close();
    window.setTimeout(() => {
      if (!window.closed) setBlocked(true);
    }, 300);
  };

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" onClick={handleClose} className="w-fit">
        Close window
      </Button>
      {blocked ? (
        <p className="text-muted-foreground text-sm">
          Your browser kept this window open. Press Ctrl+W (Cmd+W on Mac) to
          close it.
        </p>
      ) : null}
    </div>
  );
}
