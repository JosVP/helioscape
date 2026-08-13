import * as THREE from 'three';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;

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
