/**
 * Eye-gaze estimation for exam proctoring.
 *
 * Everything here is pure math over the landmarks produced by
 * `@vladmandic/human` with `face.mesh` and `face.iris` enabled, so it can be
 * unit-tested without a camera. No frames ever leave the browser.
 */

/**
 * A Human landmark point: `[x, y, z?]`. Human never returns `{ x, y }`
 * objects — annotations are `Point[]` tuples (see `@vladmandic/human` types).
 */
export type GazePoint = [number, number, number?];

export type GazeMetrics = {
  /** 0 = left edge of the eye, 1 = right edge. Neutral is ~0.5. */
  horizontal: number;
  /** 0 = top of the eye, 1 = bottom. Neutral is ~0.5. */
  vertical: number;
  /** Eye height / width. Used to ignore blinks and closed eyes. */
  eyeOpen: number;
  /** Head yaw in radians (Human reports radians). */
  yaw: number;
  /** Head pitch in radians. */
  pitch: number;
  /**
   * Head-turn proxy derived from the nose tip relative to the eye midpoint,
   * normalised by inter-eye distance. ~0 when facing the camera. Null when
   * the nose landmark is unavailable. Unlike the iris metrics, this catches
   * a natural look-away where head and eyes turn together (the iris stays
   * centred in the eye opening in that case).
   */
  yawProxy: number | null;
  /** Same idea vertically (looking down/up moves the nose tip off-axis). */
  pitchProxy: number | null;
};

export type FaceLandmarks = {
  annotations?: Record<string, GazePoint[] | undefined> | null;
  rotation?: { angle?: { yaw?: number; pitch?: number } | null } | null;
};

const LEFT_EYE_CONTOURS = [
  "leftEyeUpper0",
  "leftEyeUpper1",
  "leftEyeUpper2",
  "leftEyeLower0",
  "leftEyeLower1",
  "leftEyeLower2",
  "leftEyeLower3",
] as const;

const RIGHT_EYE_CONTOURS = [
  "rightEyeUpper0",
  "rightEyeUpper1",
  "rightEyeUpper2",
  "rightEyeLower0",
  "rightEyeLower1",
  "rightEyeLower2",
  "rightEyeLower3",
] as const;

/** Number of calibration frames collected before judging gaze. */
export const CALIBRATION_SAMPLES = 12;
/** Frames averaged together to smooth landmark jitter. */
const SMOOTHING_WINDOW = 3;

/** Iris position outside this band counts as looking left/right. */
const HORIZONTAL_MIN = 0.32;
const HORIZONTAL_MAX = 0.68;
/** Iris position outside this band counts as looking up/down. */
const VERTICAL_MIN = 0.27;
const VERTICAL_MAX = 0.76;
/** How far the head may turn from the calibrated pose, in radians. */
const YAW_DELTA = 0.35;
const PITCH_DELTA = 0.3;
/**
 * How far the nose-proxy may drift from the calibrated pose, in units of
 * inter-eye distance. A ~25° head turn shifts the protruding nose tip by
 * roughly 0.15–0.2 inter-eye units; landmark jitter after smoothing is
 * ~0.03, so these sit safely above noise while catching real turns.
 */
const YAW_PROXY_DELTA = 0.16;
const PITCH_PROXY_DELTA = 0.2;
/** A gross head turn counts even if the baseline was captured slightly off. */
const YAW_ABSOLUTE = 0.6;
/** Below this eye-open ratio the student is blinking, not looking away. */
const EYE_OPEN_MIN = 0.15;

/** Sustained deviation required before a gaze episode starts. */
export const AWAY_CONFIRM_MS = 1800;
/** Warnings before the countdown begins. */
export const WARNING_STRIKES = 3;

function collect(landmarks: FaceLandmarks, keys: readonly string[]) {
  const points: GazePoint[] = [];
  for (const key of keys) {
    const part = landmarks.annotations?.[key];
    if (Array.isArray(part)) points.push(...part);
  }
  return points;
}

function bounds(points: GazePoint[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    if (point[0] < minX) minX = point[0];
    if (point[0] > maxX) maxX = point[0];
    if (point[1] < minY) minY = point[1];
    if (point[1] > maxY) maxY = point[1];
  }
  if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) return null;
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}

function centre(points: GazePoint[]) {
  let x = 0;
  let y = 0;
  let count = 0;
  for (const point of points) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    x += point[0];
    y += point[1];
    count += 1;
  }
  return count > 0 ? { x: x / count, y: y / count } : null;
}

function eyeMetrics(
  landmarks: FaceLandmarks,
  contourKeys: readonly string[],
  irisKey: string,
) {
  const contour = bounds(collect(landmarks, contourKeys));
  const iris = centre(landmarks.annotations?.[irisKey] ?? []);
  if (!contour || !iris) return null;

  const horizontal = (iris.x - contour.minX) / contour.width;
  const vertical = (iris.y - contour.minY) / contour.height;
  const eyeOpen = contour.height / contour.width;

  if (
    !Number.isFinite(horizontal) ||
    !Number.isFinite(vertical) ||
    !Number.isFinite(eyeOpen)
  ) {
    return null;
  }

  return {
    horizontal,
    vertical,
    eyeOpen,
    cx: (contour.minX + contour.maxX) / 2,
    cy: (contour.minY + contour.maxY) / 2,
  };
}

/**
 * Extracts gaze metrics from a Human face result. Returns null when the mesh
 * or iris models are not available for this frame.
 */
export function computeGazeMetrics(face: FaceLandmarks): GazeMetrics | null {
  const left = eyeMetrics(face, LEFT_EYE_CONTOURS, "leftEyeIris");
  const right = eyeMetrics(face, RIGHT_EYE_CONTOURS, "rightEyeIris");
  if (!left || !right) return null;

  const yaw = face.rotation?.angle?.yaw;
  const pitch = face.rotation?.angle?.pitch;

  // Head-pose proxy: nose tip offset from the eye midpoint. Independent of
  // whether Human populates rotation.angle for this frame.
  const nose = centre(face.annotations?.["noseTip"] ?? []);
  const midEyeX = (left.cx + right.cx) / 2;
  const midEyeY = (left.cy + right.cy) / 2;
  const interEye = Math.hypot(right.cx - left.cx, right.cy - left.cy);
  const proxies =
    nose && Number.isFinite(interEye) && interEye > 0
      ? {
          yawProxy: (nose.x - midEyeX) / interEye,
          pitchProxy: (nose.y - midEyeY) / interEye,
        }
      : { yawProxy: null, pitchProxy: null };

  return {
    horizontal: (left.horizontal + right.horizontal) / 2,
    vertical: (left.vertical + right.vertical) / 2,
    eyeOpen: (left.eyeOpen + right.eyeOpen) / 2,
    yaw: Number.isFinite(yaw) ? (yaw as number) : 0,
    pitch: Number.isFinite(pitch) ? (pitch as number) : 0,
    ...proxies,
  };
}

function averageNullable(values: (number | null)[]): number | null {
  const present = values.filter(
    (value): value is number => value !== null && Number.isFinite(value),
  );
  if (present.length === 0) return null;
  return present.reduce((sum, value) => sum + value, 0) / present.length;
}

function averageMetrics(samples: GazeMetrics[]): GazeMetrics {
  const total = samples.reduce(
    (sum, sample) => ({
      horizontal: sum.horizontal + sample.horizontal,
      vertical: sum.vertical + sample.vertical,
      eyeOpen: sum.eyeOpen + sample.eyeOpen,
      yaw: sum.yaw + sample.yaw,
      pitch: sum.pitch + sample.pitch,
    }),
    { horizontal: 0, vertical: 0, eyeOpen: 0, yaw: 0, pitch: 0 },
  );
  const count = samples.length || 1;
  return {
    horizontal: total.horizontal / count,
    vertical: total.vertical / count,
    eyeOpen: total.eyeOpen / count,
    yaw: total.yaw / count,
    pitch: total.pitch / count,
    yawProxy: averageNullable(samples.map((sample) => sample.yawProxy)),
    pitchProxy: averageNullable(samples.map((sample) => sample.pitchProxy)),
  };
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function medianMetrics(samples: GazeMetrics[]): GazeMetrics {
  const medianNullable = (values: (number | null)[]) => {
    const present = values.filter(
      (value): value is number => value !== null && Number.isFinite(value),
    );
    return present.length > 0 ? median(present) : null;
  };
  return {
    horizontal: median(samples.map((sample) => sample.horizontal)),
    vertical: median(samples.map((sample) => sample.vertical)),
    eyeOpen: median(samples.map((sample) => sample.eyeOpen)),
    yaw: median(samples.map((sample) => sample.yaw)),
    pitch: median(samples.map((sample) => sample.pitch)),
    yawProxy: medianNullable(samples.map((sample) => sample.yawProxy)),
    pitchProxy: medianNullable(samples.map((sample) => sample.pitchProxy)),
  };
}

export type GazeVerdict = {
  /** True once the neutral baseline has been captured. */
  calibrated: boolean;
  /** True when the eyes/head are currently off-centre. */
  lookingAway: boolean;
  /** True when the frame is unusable (blink, missing iris). */
  ignored: boolean;
};

/**
 * Stateful gaze tracker: captures a neutral baseline from the first frames,
 * smooths landmark jitter, and reports whether the student is looking away.
 */
export class GazeTracker {
  private calibration: GazeMetrics[] = [];
  private baseline: GazeMetrics | null = null;
  private recent: GazeMetrics[] = [];

  get calibrated() {
    return this.baseline !== null;
  }

  /** Calibration frames collected so far (0..CALIBRATION_SAMPLES). */
  get calibrationCount() {
    return this.baseline ? CALIBRATION_SAMPLES : this.calibration.length;
  }

  reset() {
    this.calibration = [];
    this.baseline = null;
    this.recent = [];
  }

  push(metrics: GazeMetrics): GazeVerdict {
    if (!this.baseline) {
      // A gross head turn during calibration would poison the baseline:
      // discard what we have and start counting again once facing forward.
      const grossTurn =
        Math.abs(metrics.yaw) > YAW_ABSOLUTE ||
        (metrics.yawProxy !== null && Math.abs(metrics.yawProxy) > 0.45);
      if (grossTurn) {
        this.calibration = [];
        return { calibrated: false, lookingAway: false, ignored: false };
      }
      this.calibration.push(metrics);
      if (this.calibration.length >= CALIBRATION_SAMPLES) {
        this.baseline = medianMetrics(this.calibration);
        this.recent = [];
      }
      return {
        calibrated: this.baseline !== null,
        lookingAway: false,
        ignored: false,
      };
    }

    this.recent.push(metrics);
    if (this.recent.length > SMOOTHING_WINDOW) this.recent.shift();
    const smooth = averageMetrics(this.recent);

    // Judge blinks on the raw latest frame: smoothing would dilute a short
    // blink above the threshold and misreport it as a gaze verdict.
    if (metrics.eyeOpen < EYE_OPEN_MIN || smooth.eyeOpen < EYE_OPEN_MIN) {
      return { calibrated: true, lookingAway: false, ignored: true };
    }

    const base = this.baseline;
    const yawProxyAway =
      smooth.yawProxy !== null &&
      base.yawProxy !== null &&
      Math.abs(smooth.yawProxy - base.yawProxy) > YAW_PROXY_DELTA;
    const pitchProxyAway =
      smooth.pitchProxy !== null &&
      base.pitchProxy !== null &&
      Math.abs(smooth.pitchProxy - base.pitchProxy) > PITCH_PROXY_DELTA;
    const lookingAway =
      smooth.horizontal < HORIZONTAL_MIN ||
      smooth.horizontal > HORIZONTAL_MAX ||
      smooth.vertical < VERTICAL_MIN ||
      smooth.vertical > VERTICAL_MAX ||
      Math.abs(smooth.yaw - base.yaw) > YAW_DELTA ||
      Math.abs(smooth.pitch - base.pitch) > PITCH_DELTA ||
      Math.abs(smooth.yaw) > YAW_ABSOLUTE ||
      yawProxyAway ||
      pitchProxyAway;

    return { calibrated: true, lookingAway, ignored: false };
  }
}
