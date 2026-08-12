import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveOrrerySafeFrame } from './orrery-camera-math';
import { setOrreryFocusNdc } from './orrery-focus-frame';
import { DEFAULT_ORRERY_CAMERA_CONFIG } from './orrery-scene.config';

describe('orrery focus frame', () => {
  it('matches planetZoom.lookAt to the radial label inside the UI-safe viewport', () => {
    const viewport = { width: 1200, height: 800 };
    const insets = { top: 104, right: 0, bottom: 88, left: 256 };
    const safeFrame = resolveOrrerySafeFrame(viewport, insets);
    const focusNdc = new THREE.Vector2();
    setOrreryFocusNdc(focusNdc, safeFrame);
    const pixelX = (focusNdc.x + 1) / 2 * viewport.width;
    const pixelY = (1 - focusNdc.y) / 2 * viewport.height;
    const config = DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt;

    expect(pixelX).toBeCloseTo(insets.left + config.x * (viewport.width - insets.left));
    expect(pixelY).toBeCloseTo(insets.top + config.y *
      (viewport.height - insets.top - insets.bottom));
  });
});
