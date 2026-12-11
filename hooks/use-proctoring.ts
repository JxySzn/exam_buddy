"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import type { SubmitReason } from "@/lib/exams/types";
import {
  ProctoringAnnouncer,
  numberClip,
} from "@/lib/proctoring/announcer";
type HumanInstance = {
  load: () => Promise<void>;
  detect: (input: HTMLVideoElement) => Promise<{ face: unknown[] }>;
  close?: () => void;
};

type HumanModule = {
  Human: new (config?: Record<string, unknown>) => HumanInstance;
};

export type ProctoringStatus = {
  cameraReady: boolean;
  cameraError: string | null;
  facePresent: boolean;
  /** Seconds left before auto-submit, or null when not counting down. */
  graceRemaining: number | null;
  lastViolation: SubmitReason | null;
  /** The browser blocked audio; the UI should ask for a click. */
  soundBlocked: boolean;
  /** True after a user gesture successfully unlocked the AudioContext. */
  soundUnlocked: boolean;
};

type UseProctoringOptions = {
  enabled: boolean;
  requireCamera: boolean;
  autoSubmitOnLeave: boolean;
  graceSeconds: number;
  videoRef: RefObject<HTMLVideoElement | null>;
  onAutoSubmit: (reason: SubmitReason) => void;
  onViolation?: (reason: SubmitReason) => void;
  onPageHide?: () => void;
  /** While true, losing focus or visibility is expected (an exam link window is open). */
  leaveSuspendedRef?: RefObject<boolean>;
};

const HUMAN_CONFIG = {
  backend: "webgl",
  modelBasePath: "/human-models/",
  face: {
    enabled: true,
    detector: {
      enabled: true,
      rotation: false,
      maxDetected: 1,
      minConfidence: 0.5,
      modelPath: "blazeface.json",
    },
    // Detector-only: face-in-frame presence, no mesh/iris gaze estimation.
    mesh: { enabled: false },
    iris: { enabled: false },
    emotion: { enabled: false },
    antispoof: { enabled: false },
    liveness: { enabled: false },
    description: { enabled: false },
    gear: { enabled: false },
  },
  body: { enabled: false },
  hand: { enabled: false },
  object: { enabled: false },
  gesture: { enabled: false },
  segmentation: { enabled: false },
  filter: { enabled: false },
};

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/**
 * Runs exam proctoring on the client:
 * - face-in-frame detection via @vladmandic/human (detector only),
 * - a siren + spoken warning and countdown when the face leaves the frame
 *   or the student leaves the tab/window, auto-submitting at the end,
 * - tab switch / window blur detection,
 * - close/reload warnings.
 *
 * The same rules are re-enforced server-side by the heartbeat and submit
 * routes, so disabling JS does not bypass the leave rule.
 */
export function useProctoring({
  enabled,
  requireCamera,
  autoSubmitOnLeave,
  graceSeconds,
  videoRef,
  onAutoSubmit,
  onViolation,
  onPageHide,
  leaveSuspendedRef,
}: UseProctoringOptions) {
  const [status, setStatus] = useState<ProctoringStatus>({
    cameraReady: false,
    cameraError: null,
    facePresent: false,
    graceRemaining: null,
    lastViolation: null,
    soundBlocked: false,
    soundUnlocked: false,
  });

  const streamRef = useRef<MediaStream | null>(null);
  const humanRef = useRef<HumanInstance | null>(null);
  const detectTimerRef = useRef<number | null>(null);
  const graceTimeoutRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const graceReasonRef = useRef<SubmitReason | null>(null);
  const submittedRef = useRef(false);
  const armedRef = useRef(false);
  const callbacksRef = useRef({ onAutoSubmit, onViolation, onPageHide });

  const announcerRef = useRef<ProctoringAnnouncer | null>(null);
  const detectingRef = useRef(false);

  useEffect(() => {
    callbacksRef.current = { onAutoSubmit, onViolation, onPageHide };
  }, [onAutoSubmit, onViolation, onPageHide]);

  const getAnnouncer = useCallback(() => {
    if (!announcerRef.current) {
      announcerRef.current = new ProctoringAnnouncer();
    }
    return announcerRef.current;
  }, []);

  const syncSoundBlocked = useCallback(() => {
    const announcer = getAnnouncer();
    const blocked = announcer.soundBlocked;
    const unlocked = announcer.isUnlocked;
    setStatus((current) =>
      current.soundBlocked === blocked && current.soundUnlocked === unlocked
        ? current
        : { ...current, soundBlocked: blocked, soundUnlocked: unlocked },
    );
  }, [getAnnouncer]);

  const clearGrace = useCallback(() => {
    if (graceTimeoutRef.current !== null) {
      window.clearTimeout(graceTimeoutRef.current);
      graceTimeoutRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const cancelGrace = useCallback(() => {
    clearGrace();
    graceReasonRef.current = null;
    announcerRef.current?.stopAll();
    setStatus((current) =>
      current.graceRemaining === null
        ? current
        : { ...current, graceRemaining: null },
    );
  }, [clearGrace]);

  const triggerLeave = useCallback(
    (reason: SubmitReason) => {
      if (submittedRef.current || graceReasonRef.current || !armedRef.current)
        return;

      graceReasonRef.current = reason;
      callbacksRef.current.onViolation?.(reason);

      let remaining = graceSeconds;
      setStatus((current) => ({
        ...current,
        lastViolation: reason,
        graceRemaining: remaining,
      }));

      // Voice + siren: play the warning intro first, then count down aloud.
      // The countdown (UI ticks and the submit deadline) starts only when
      // the spoken counting starts — not while the warning intro is playing.
      // Stops via cancelGrace (return) or the timeout below (submit).
      const announcer = getAnnouncer();
      announcer.startSiren();
      window.setTimeout(syncSoundBlocked, 500);
      void (async () => {
        await announcer.play("return-intro");
        syncSoundBlocked();
        if (graceReasonRef.current !== reason || submittedRef.current) return;

        // Anchor ticking and the submit deadline to the first spoken number.
        countdownTimerRef.current = window.setInterval(() => {
          remaining = Math.max(0, remaining - 1);
          setStatus((current) => ({ ...current, graceRemaining: remaining }));
        }, 1000);

        graceTimeoutRef.current = window.setTimeout(
          () => {
            clearGrace();
            announcerRef.current?.stopAll();
            if (submittedRef.current) return;
            submittedRef.current = true;
            graceReasonRef.current = null;
            setStatus((current) => ({ ...current, graceRemaining: 0 }));
            callbacksRef.current.onAutoSubmit(reason);
          },
          Math.max(1, graceSeconds) * 1000,
        );

        let spoken = graceSeconds;
        while (spoken >= 1) {
          if (graceReasonRef.current !== reason || submittedRef.current)
            return;
          void announcer.play(numberClip(spoken));
          await wait(1000);
          spoken -= 1;
        }
      })();
    },
    [clearGrace, getAnnouncer, graceSeconds, syncSoundBlocked],
  );

  // Unlock audio on the first gesture anywhere on the page. The dedicated
  // "Test alarm" button calls the same unlock path with a visible result.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleGesture = () => {
      void getAnnouncer()
        .unlock()
        .then((unlocked) => {
          if (unlocked) syncSoundBlocked();
        });
    };

    window.addEventListener("pointerdown", handleGesture, { once: true });
    window.addEventListener("keydown", handleGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", handleGesture);
      window.removeEventListener("keydown", handleGesture);
    };
  }, [getAnnouncer, syncSoundBlocked]);

  useEffect(() => {
    return () => {
      announcerRef.current?.destroy();
      announcerRef.current = null;
    };
  }, []);

  // Camera + face-in-frame detection.
  useEffect(() => {
    if (!enabled || !requireCamera) return;
    let cancelled = false;

    async function setup() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 320 },
            height: { ideal: 240 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.muted = true;
          await video.play().catch(() => undefined);
        }

        setStatus((current) => ({
          ...current,
          cameraReady: true,
          cameraError: null,
        }));
        // Only arm leave-detection once the camera prompt is resolved, so the
        // permission dialog stealing focus cannot auto-submit the exam.
        armedRef.current = true;
      } catch (error) {
        const denied =
          error instanceof DOMException && error.name === "NotAllowedError";
        setStatus((current) => ({
          ...current,
          cameraReady: false,
          cameraError: denied
            ? "Camera permission was denied. Allow camera access to continue."
            : "Camera could not be started. Check your device and try again.",
        }));
        return;
      }

      try {
        const mod = (await import(
          "@vladmandic/human"
        )) as unknown as HumanModule;
        const human = new mod.Human(HUMAN_CONFIG);
        await human.load();
        if (cancelled) {
          human.close?.();
          return;
        }
        humanRef.current = human;

        const interval = 1500;

        detectTimerRef.current = window.setInterval(async () => {
          const video = videoRef.current;
          const instance = humanRef.current;
          if (!video || !instance || video.readyState < 2) return;
          if (detectingRef.current) return;
          detectingRef.current = true;

          try {
            const result = await instance.detect(video);
            const face = Array.isArray(result?.face)
              ? result.face[0]
              : undefined;
            const present = Boolean(face);

            setStatus((current) =>
              current.facePresent === present
                ? current
                : { ...current, facePresent: present },
            );

            if (!present) {
              if (!graceReasonRef.current) triggerLeave("face_lost");
              return;
            }

            if (graceReasonRef.current === "face_lost") cancelGrace();
          } catch {
            // A single failed frame is not a violation.
          } finally {
            detectingRef.current = false;
          }
        }, interval);
      } catch (error) {
        console.error("Face detection failed to initialise", error);
      }
    }

    void setup();

    return () => {
      cancelled = true;
      if (detectTimerRef.current !== null) {
        window.clearInterval(detectTimerRef.current);
        detectTimerRef.current = null;
      }
      announcerRef.current?.stopAll();
      detectingRef.current = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      humanRef.current?.close?.();
      humanRef.current = null;
      armedRef.current = false;
      setStatus((current) => ({
        ...current,
        cameraReady: false,
        facePresent: false,
      }));
    };
  }, [enabled, requireCamera, videoRef, triggerLeave, cancelGrace]);

  // Arm leave detection immediately when camera proctoring is not required.
  useEffect(() => {
    if (enabled && !requireCamera) {
      armedRef.current = true;
    }
    return () => {
      armedRef.current = false;
    };
  }, [enabled, requireCamera]);

  // Leave / close detection when the exam allows it.
  useEffect(() => {
    if (!enabled) return;

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (autoSubmitOnLeave && !leaveSuspendedRef?.current) {
          triggerLeave("tab_hidden");
        }
        return;
      }
      if (graceReasonRef.current === "tab_hidden") cancelGrace();
    };

    const handleBlur = () => {
      if (autoSubmitOnLeave && !leaveSuspendedRef?.current) {
        triggerLeave("window_blur");
      }
    };

    const handleFocus = () => {
      if (
        graceReasonRef.current === "window_blur" ||
        graceReasonRef.current === "tab_hidden"
      ) {
        cancelGrace();
      }
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (submittedRef.current || !autoSubmitOnLeave) return;
      event.preventDefault();
      event.returnValue = "";
    };

    const handlePageHide = () => {
      if (submittedRef.current || !autoSubmitOnLeave || !armedRef.current)
        return;
      callbacksRef.current.onPageHide?.();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [enabled, autoSubmitOnLeave, triggerLeave, cancelGrace, leaveSuspendedRef]);

  useEffect(() => clearGrace, [clearGrace]);

  const enableSound = useCallback(async () => {
    const unlocked = await getAnnouncer().unlock();
    setStatus((current) =>
      current.soundBlocked === !unlocked
        ? current
        : { ...current, soundBlocked: !unlocked },
    );
    syncSoundBlocked();
  }, [getAnnouncer, syncSoundBlocked]);

  /**
   * Preflight sound check: unlocks audio from the click, blips the siren and
   * plays the test clip. Resolves true only if both paths actually sounded,
   * so the UI can gate exam entry on audible alarms.
   */
  const testAlarm = useCallback(async () => {
    const announcer = getAnnouncer();
    const unlocked = await announcer.unlock();
    syncSoundBlocked();
    if (!unlocked) return false;
    announcer.startSiren();
    const played = await announcer.play("test-alarm");
    announcer.stopSiren();
    syncSoundBlocked();
    return played;
  }, [getAnnouncer, syncSoundBlocked]);

  return { ...status, enableSound, testAlarm };
}

export type ProctoringController = ReturnType<typeof useProctoring>;
