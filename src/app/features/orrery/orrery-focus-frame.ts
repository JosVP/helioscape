import * as THREE from 'three';
import { DEFAULT_ORRERY_CAMERA_CONFIG } from './orrery-scene.config';
import type { OrrerySafeFrame } from './orrery-camera-math';

/** Resolves focused-body placement as NDC inside the responsive UI-safe viewport. */
export function setOrreryFocusNdc(
  output: THREE.Vector2,
  safeFrame: OrrerySafeFrame,
): void {
  const focus = DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt;
  output.set(
    safeFrame.centerNdcX + (focus.x * 2 - 1) * safeFrame.widthRatio,
    safeFrame.centerNdcY + (1 - focus.y * 2) * safeFrame.heightRatio,
  );
}
