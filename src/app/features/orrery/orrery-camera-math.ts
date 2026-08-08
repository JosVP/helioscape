import * as THREE from 'three';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;
const ZOOM_EASING_X1 = 0.65;
const ZOOM_EASING_Y1 = 0;
const ZOOM_EASING_X2 = 0.35;
const ZOOM_EASING_Y2 = 1;
const BEZIER_NEWTON_ITERATIONS = 6;
const BEZIER_MIN_SLOPE = 0.000001;

export interface OrreryViewportSize {
  readonly width: number;
  readonly height: number;
}

export interface OrreryViewportInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface OrrerySafeFrame {
  readonly widthRatio: number;
  readonly heightRatio: number;
  readonly centerNdcX: number;
  readonly centerNdcY: number;
}

export const FULL_ORRERY_SAFE_FRAME: OrrerySafeFrame = {
  widthRatio: 1,
  heightRatio: 1,
  centerNdcX: 0,
  centerNdcY: 0,
};

export function resolveOrrerySafeFrame(
  viewport: OrreryViewportSize,
  insets: OrreryViewportInsets,
): OrrerySafeFrame {
  const safeWidth = Math.max(1, viewport.width - insets.left - insets.right);
  const safeHeight = Math.max(1, viewport.height - insets.top - insets.bottom);
  return {
    widthRatio: Math.min(1, safeWidth / viewport.width),
    heightRatio: Math.min(1, safeHeight / viewport.height),
    centerNdcX: (insets.left - insets.right) / viewport.width,
    centerNdcY: (insets.bottom - insets.top) / viewport.height,
  };
}

export function resolveOrreryZoomEasing(progress: number): number {
  const clampedProgress = Math.min(1, Math.max(0, progress));
  if (clampedProgress === 0 || clampedProgress === 1) return clampedProgress;

  let curvePosition = clampedProgress;
  for (let iteration = 0; iteration < BEZIER_NEWTON_ITERATIONS; iteration += 1) {
    const slope = getCubicBezierSlope(curvePosition, ZOOM_EASING_X1, ZOOM_EASING_X2);
    if (Math.abs(slope) < BEZIER_MIN_SLOPE) break;
    const error = getCubicBezierCoordinate(curvePosition, ZOOM_EASING_X1, ZOOM_EASING_X2) -
      clampedProgress;
    curvePosition = Math.min(1, Math.max(0, curvePosition - error / slope));
  }
  return getCubicBezierCoordinate(curvePosition, ZOOM_EASING_Y1, ZOOM_EASING_Y2);
}

export function getVisibleViewportSize(camera: OrreryCamera, distance: number): OrreryViewportSize {
  if (camera instanceof THREE.OrthographicCamera) {
    return {
      width: (camera.right - camera.left) / camera.zoom,
      height: (camera.top - camera.bottom) / camera.zoom,
    };
  }
  const height = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance;
  return { width: height * camera.aspect, height };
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
