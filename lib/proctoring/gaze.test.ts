/**
 * Run with: bun test lib/proctoring/gaze.test.ts
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  CALIBRATION_SAMPLES,
  GazeTracker,
  computeGazeMetrics,
  type FaceLandmarks,
  type GazePoint,
} from "./gaze";

/**
 * Builds a face in the shape `@vladmandic/human` actually returns at runtime:
 * annotation points are `[x, y, z?]` tuples, NOT `{ x, y }` objects.
 * Regression fixture for the calibration-stuck-at-0% bug, where the tracker
 * assumed object points and `computeGazeMetrics` always returned null.
 */
function faceFixture(irisXOffset = 0): FaceLandmarks {
  const eye = (minX: number, irisX: number): Record<string, GazePoint[]> => {
    const top: GazePoint[] = [
      [minX, 100],
      [minX + 40, 100],
    ];
    const bottom: GazePoint[] = [
      [minX, 115],
      [minX + 40, 115],
    ];
    const iris: GazePoint[] = [
      [irisX, 107],
      [irisX + 2, 107],
      [irisX + 2, 109],
      [irisX + 1, 109],
      [irisX + 1, 107],
    ];
    return {
      EyeUpper0: top,
      EyeUpper1: top,
      EyeUpper2: top,
      EyeLower0: bottom,
      EyeLower1: bottom,
      EyeLower2: bottom,
      EyeLower3: bottom,
      EyeIris: iris,
    };
  };

  const withPrefix = (
    parts: Record<string, GazePoint[]>,
    prefix: "left" | "right",
  ) =>
    Object.fromEntries(
      Object.entries(parts).map(([key, value]) => [`${prefix}${key}`, value]),
    ) as Record<string, GazePoint[]>;

  const annotations: Record<string, GazePoint[] | undefined> = {
    ...withPrefix(eye(100, 120 + irisXOffset), "left"),
    ...withPrefix(eye(200, 220 + irisXOffset), "right"),
    // Nose tip midway between the eye centres: yaw proxy ~0 (facing camera).
    noseTip: [[170, 132]],
  };

  return {
    annotations,
    rotation: { angle: { yaw: 0, pitch: 0 } },
  };
}

function closeTo(actual: number, expected: number, epsilon = 0.05) {
  assert.ok(
    Math.abs(actual - expected) < epsilon,
    `expected ${actual} to be close to ${expected}`,
  );
}

describe("computeGazeMetrics with real Human tuple points", () => {
  test("returns metrics instead of null for [x, y, z] points", () => {
    const metrics = computeGazeMetrics(faceFixture());
    assert.notEqual(metrics, null);
    closeTo(metrics!.horizontal, 0.5);
    assert.ok(metrics!.eyeOpen > 0.15);
    closeTo(metrics!.yawProxy!, 0, 0.01);
  });

  test("returns null when iris landmarks are missing", () => {
    const face = faceFixture();
    face.annotations!.leftEyeIris = undefined;
    assert.equal(computeGazeMetrics(face), null);
  });
});

describe("GazeTracker calibration", () => {
  test("calibrates after CALIBRATION_SAMPLES frontal frames", () => {
    const tracker = new GazeTracker();
    const metrics = computeGazeMetrics(faceFixture())!;
    for (let i = 1; i < CALIBRATION_SAMPLES; i++) {
      assert.equal(tracker.push(metrics).calibrated, false);
      assert.equal(tracker.calibrationCount, i);
    }
    assert.equal(tracker.push(metrics).calibrated, true);
    assert.equal(tracker.calibrationCount, CALIBRATION_SAMPLES);
  });

  test("a gross head turn during calibration resets progress", () => {
    const tracker = new GazeTracker();
    const frontal = computeGazeMetrics(faceFixture())!;
    for (let i = 0; i < 5; i++) tracker.push(frontal);
    assert.equal(tracker.calibrationCount, 5);

    tracker.push({ ...frontal, yawProxy: 0.9 });
    assert.equal(tracker.calibrationCount, 0);
    assert.equal(tracker.calibrated, false);
  });

  test("flags looking away once calibrated", () => {
    const tracker = new GazeTracker();
    const frontal = computeGazeMetrics(faceFixture())!;
    for (let i = 0; i < CALIBRATION_SAMPLES; i++) tracker.push(frontal);

    const away = computeGazeMetrics(faceFixture(18))!;
    // Smooth over the 3-frame window before judging.
    tracker.push(away);
    tracker.push(away);
    const verdict = tracker.push(away);
    assert.equal(verdict.calibrated, true);
    assert.equal(verdict.lookingAway, true);
  });
});
