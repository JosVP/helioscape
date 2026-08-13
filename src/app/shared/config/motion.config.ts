const STANDARD_EASING_X1 = 0.65;
const STANDARD_EASING_Y1 = 0;
const STANDARD_EASING_X2 = 0.35;
const STANDARD_EASING_Y2 = 1;
const BEZIER_NEWTON_ITERATIONS = 6;
const BEZIER_MIN_SLOPE = 0.000001;

/** Canonical duration for spatial camera and object transitions. */
export const STANDARD_MOTION_DURATION_MS = 700;

/** Canonical cubic-bezier(0.65, 0, 0.35, 1) easing for spatial motion. */
export function resolveStandardMotionEasing(progress: number): number {
  const clampedProgress = Math.min(1, Math.max(0, progress));
  if (clampedProgress === 0 || clampedProgress === 1) return clampedProgress;
  let curvePosition = clampedProgress;
  for (let iteration = 0; iteration < BEZIER_NEWTON_ITERATIONS; iteration += 1) {
    const slope = getCubicBezierSlope(curvePosition, STANDARD_EASING_X1, STANDARD_EASING_X2);
    if (Math.abs(slope) < BEZIER_MIN_SLOPE) break;
    const error = getCubicBezierCoordinate(
      curvePosition, STANDARD_EASING_X1, STANDARD_EASING_X2,
    ) - clampedProgress;
    curvePosition = Math.min(1, Math.max(0, curvePosition - error / slope));
  }
  return getCubicBezierCoordinate(curvePosition, STANDARD_EASING_Y1, STANDARD_EASING_Y2);
}

function getCubicBezierCoordinate(position: number, point1: number, point2: number): number {
  const inversePosition = 1 - position;
  return 3 * inversePosition * inversePosition * position * point1 +
    3 * inversePosition * position * position * point2 + position * position * position;
}

function getCubicBezierSlope(position: number, point1: number, point2: number): number {
  const inversePosition = 1 - position;
  return 3 * inversePosition * inversePosition * point1 +
    6 * inversePosition * position * (point2 - point1) +
    3 * position * position * (1 - point2);
}
