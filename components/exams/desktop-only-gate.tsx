"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, Copy, Monitor } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DESKTOP_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

export function DesktopOnlyGate({ children }: { children: ReactNode }) {
  const isDesktop = useSyncExternalStore(subscribe, getSnapshot, () => true);

  return (
    <>
      {children}
      <Dialog open={!isDesktop}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-md"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader className="items-start gap-4 text-left">
            <span className="bg-brand/10 text-brand flex size-12 items-center justify-center rounded-full">
              <Monitor className="size-6" />
            </span>
            <div className="flex flex-col gap-2">
              <DialogTitle className="text-xl">
                Continue on a computer
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed">
                This exam can only be taken on a desktop or laptop with a
                mouse or trackpad, on a screen at least 1024 pixels wide.
                Phones and tablets are not supported.
              </DialogDescription>
            </div>
          </DialogHeader>
          <CopyLinkButton />
          <p className="text-muted-foreground text-xs">
            Open the link on a computer. This page continues automatically
            once the screen is large enough.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button type="button" variant="outline" onClick={copyLink} className="w-full">
      {copied ? (
        <Check data-icon="inline-start" />
      ) : (
        <Copy data-icon="inline-start" />
      )}
      {copied ? "Link copied" : "Copy exam link"}
    </Button>
  );
}
