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
import {
  AWAY_CONFIRM_MS,
  CALIBRATION_SAMPLES,
  GazeTracker,
  WARNING_STRIKES,
  computeGazeMetrics,
  type FaceLandmarks,
} from "@/lib/proctoring/gaze";

/** Shape of one Human face result (landmarks are `[x, y, z?]` tuples). */
type HumanFace = FaceLandmarks;

type HumanInstance = {
  load: () => Promise<void>;
  detect: (input: HTMLVideoElement) => Promise<{ face: HumanFace[] }>;
  close?: () => void;
};

type HumanModule = {
  Human: new (config?: Record<string, unknown>) => HumanInstance;
};

export type ProctoringPhase = "idle" | "warning" | "countdown";

export type ProctoringStatus = {
  cameraReady: boolean;
  cameraError: string | null;
  facePresent: boolean;
  /** True once the gaze baseline has been captured. */
  gazeReady: boolean;
  /** 0..1 calibration progress while the baseline is being captured. */
  calibrationProgress: number;
  /**
   * True when a face is detected but eye/iris landmarks are unavailable, so
   * calibration cannot progress. Surfaced instead of silently freezing at 0%.
   */
  gazeLandmarksMissing: boolean;
  /** True when the eyes/head are currently off-centre. */
  lookingAway: boolean;
  /** Look-away episodes counted for this attempt (persisted server-side). */
  gazeStrikes: number;
  phase: ProctoringPhase;
  /** 1..3 while a warning is on screen. */
  warningNumber: number | null;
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
  requireGazeCheck: boolean;
  autoSubmitOnLeave: boolean;
  graceSeconds: number;
  lookAwayGraceSeconds: number;
  initialGazeStrikes: number;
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
    mesh: { enabled: true, keepInvalid: false },
    iris: { enabled: true },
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

/** How long a warning stays on screen before escalating if the student is still away. */
const WARNING_HOLD_MS = 6000;

/**
 * Runs exam proctoring on the client:
 * - face presence and eye-gaze detection via @vladmandic/human,
 * - a siren + spoken warnings when the student looks away,
 * - a spoken 10-second countdown that auto-submits,
 * - tab switch / window blur detection,
 * - close/reload warnings.
 *
 * The same rules are re-enforced server-side by the heartbeat and submit
 * routes, so disabling JS does not bypass the leave rule.
 */
export function useProctoring({
  enabled,
  requireCamera,
  requireGazeCheck,
  autoSubmitOnLeave,
  graceSeconds,
  lookAwayGraceSeconds,
  initialGazeStrikes,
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
    gazeReady: false,
    calibrationProgress: 0,
    gazeLandmarksMissing: false,
    lookingAway: false,
    gazeStrikes: initialGazeStrikes,
    phase: "idle",
    warningNumber: null,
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
  const gazeTrackerRef = useRef<GazeTracker | null>(null);
  const gazeStrikesRef = useRef(initialGazeStrikes);
  const episodeRef = useRef(false);
  const episodeTokenRef = useRef(0);
  const awaySinceRef = useRef<number | null>(null);
  const lookingAwayRef = useRef(false);
  const gazeReadyRef = useRef(false);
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

  useEffect(() => {
    if (initialGazeStrikes <= gazeStrikesRef.current) return;
    gazeStrikesRef.current = initialGazeStrikes;
    setStatus((current) =>
      current.gazeStrikes === initialGazeStrikes
        ? current
        : { ...current, gazeStrikes: initialGazeStrikes },
    );
  }, [initialGazeStrikes]);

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

  const endGazeEpisode = useCallback(() => {
    if (!episodeRef.current) return;
    episodeRef.current = false;
    episodeTokenRef.current += 1;
    announcerRef.current?.stopAll();
    setStatus((current) => ({
      ...current,
      phase: "idle",
      warningNumber: null,
      graceRemaining: null,
    }));
  }, []);

  const triggerLeave = useCallback(
    (reason: SubmitReason) => {
      if (submittedRef.current || graceReasonRef.current || !armedRef.current)
        return;

      endGazeEpisode();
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
    [clearGrace, endGazeEpisode, getAnnouncer, graceSeconds, syncSoundBlocked],
  );

  const startGazeEpisode = useCallback(() => {
    if (
      submittedRef.current ||
      episodeRef.current ||
      graceReasonRef.current ||
      !armedRef.current
    ) {
      return;
    }

    episodeRef.current = true;
    const token = episodeTokenRef.current + 1;
    episodeTokenRef.current = token;

    const announcer = getAnnouncer();
    announcer.startSiren();
    window.setTimeout(syncSoundBlocked, 600);

    void (async () => {
      let strikes = gazeStrikesRef.current;

      while (true) {
        strikes += 1;
        gazeStrikesRef.current = strikes;
        callbacksRef.current.onViolation?.("gaze_away");

        if (strikes <= WARNING_STRIKES) {
          setStatus((current) => ({
            ...current,
            phase: "warning",
            warningNumber: strikes,
            graceRemaining: null,
            lastViolation: "gaze_away",
            gazeStrikes: strikes,
          }));

          await announcer.play(`warning-${strikes}`);
          syncSoundBlocked();
          if (token !== episodeTokenRef.current || submittedRef.current) return;

          // Still looking away? Escalate instead of waiting forever.
          await wait(WARNING_HOLD_MS);
          if (token !== episodeTokenRef.current || submittedRef.current) return;
          if (awaySinceRef.current === null) return;
          continue;
        }

        setStatus((current) => ({
          ...current,
          phase: "countdown",
          warningNumber: null,
          graceRemaining: lookAwayGraceSeconds,
          lastViolation: "gaze_away",
          gazeStrikes: strikes,
        }));

        await announcer.play("countdown-intro");
        syncSoundBlocked();
        if (token !== episodeTokenRef.current || submittedRef.current) return;

        for (
          let remaining = lookAwayGraceSeconds;
          remaining >= 1;
          remaining -= 1
        ) {
          setStatus((current) => ({ ...current, graceRemaining: remaining }));
          void announcer.play(numberClip(remaining));
          await wait(1000);
          if (token !== episodeTokenRef.current || submittedRef.current) return;
        }

        if (token !== episodeTokenRef.current || submittedRef.current) return;
        episodeRef.current = false;
        announcer.stopAll();
        submittedRef.current = true;
        setStatus((current) => ({
          ...current,
          phase: "idle",
          graceRemaining: 0,
        }));
        callbacksRef.current.onAutoSubmit("gaze_away");
        return;
      }
    })();
  }, [getAnnouncer, lookAwayGraceSeconds, syncSoundBlocked]);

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

  // Camera + face presence + gaze detection.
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

        if (requireGazeCheck) {
          gazeTrackerRef.current = new GazeTracker();
        }

        const interval = requireGazeCheck ? 300 : 1500;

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
              setStatus((current) =>
                current.gazeLandmarksMissing
                  ? { ...current, gazeLandmarksMissing: false }
                  : current,
              );
              if (lookingAwayRef.current) {
                lookingAwayRef.current = false;
                setStatus((current) => ({ ...current, lookingAway: false }));
              }
              // Mid-episode, a lost face is still "away": keep the warning
              // escalation running instead of silently cancelling it. Only
              // when no episode is active does face loss go through the
              // leave countdown.
              if (!episodeRef.current) {
                awaySinceRef.current = null;
                if (!graceReasonRef.current) triggerLeave("face_lost");
              }
              return;
            }

            if (graceReasonRef.current === "face_lost") cancelGrace();

            if (!requireGazeCheck || !face) return;

            const metrics = computeGazeMetrics(face);
            const tracker = gazeTrackerRef.current;
            if (!metrics || !tracker) {
              // Face is present but eye/iris landmarks are unavailable:
              // surface it instead of silently freezing calibration at 0%.
              setStatus((current) =>
                current.gazeLandmarksMissing
                  ? current
                  : { ...current, gazeLandmarksMissing: true },
              );
              return;
            }
            setStatus((current) =>
              current.gazeLandmarksMissing
                ? { ...current, gazeLandmarksMissing: false }
                : current,
            );

            const verdict = tracker.push(metrics);

            if (verdict.calibrated && !gazeReadyRef.current) {
              gazeReadyRef.current = true;
              setStatus((current) => ({
                ...current,
                gazeReady: true,
                calibrationProgress: 1,
              }));
            } else if (!verdict.calibrated) {
              const progress = Math.min(
                1,
                tracker.calibrationCount / CALIBRATION_SAMPLES,
              );
              setStatus((current) =>
                current.calibrationProgress === progress
                  ? current
                  : { ...current, calibrationProgress: progress },
              );
            }

            if (!verdict.calibrated || verdict.ignored) return;

            if (verdict.lookingAway) {
              if (awaySinceRef.current === null) {
                awaySinceRef.current = performance.now();
              }
              if (!lookingAwayRef.current) {
                lookingAwayRef.current = true;
                setStatus((current) => ({ ...current, lookingAway: true }));
              }
              if (
                !episodeRef.current &&
                performance.now() - awaySinceRef.current >= AWAY_CONFIRM_MS
              ) {
                startGazeEpisode();
              }
            } else {
              awaySinceRef.current = null;
              if (lookingAwayRef.current) {
                lookingAwayRef.current = false;
                setStatus((current) => ({ ...current, lookingAway: false }));
              }
              endGazeEpisode();
            }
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
      episodeRef.current = false;
      episodeTokenRef.current += 1;
      announcerRef.current?.stopAll();
      gazeTrackerRef.current?.reset();
      gazeTrackerRef.current = null;
      gazeReadyRef.current = false;
      lookingAwayRef.current = false;
      awaySinceRef.current = null;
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
        gazeReady: false,
        calibrationProgress: 0,
        gazeLandmarksMissing: false,
        lookingAway: false,
      }));
    };
  }, [
    enabled,
    requireCamera,
    requireGazeCheck,
    videoRef,
    triggerLeave,
    cancelGrace,
    endGazeEpisode,
    startGazeEpisode,
  ]);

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

  /** Discards the gaze baseline so calibration runs again from scratch. */
  const recalibrate = useCallback(() => {
    endGazeEpisode();
    gazeTrackerRef.current?.reset();
    gazeReadyRef.current = false;
    awaySinceRef.current = null;
    lookingAwayRef.current = false;
    setStatus((current) => ({
      ...current,
      gazeReady: false,
      calibrationProgress: 0,
      gazeLandmarksMissing: false,
      lookingAway: false,
    }));
  }, [endGazeEpisode]);

  return { ...status, enableSound, testAlarm, recalibrate };
}

export type ProctoringController = ReturnType<typeof useProctoring>;
