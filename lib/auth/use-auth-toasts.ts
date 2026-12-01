"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type AuthToastState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
      error?: string;
      success?: string;
      redirectTo?: string;
    }
  | undefined;

export function useAuthToasts(state: AuthToastState) {
  const router = useRouter();

  useEffect(() => {
    if (!state) return;

    for (const messages of Object.values(state.errors ?? {})) {
      messages?.forEach((message) => toast.error(message));
    }

    const error = state.error ?? state.message;
    if (error) {
      toast.error(error);
    }

    if (state.success) {
      toast.success(state.success);
    }

    if (state.redirectTo) {
      router.replace(state.redirectTo);
    }
  }, [state, router]);
}
