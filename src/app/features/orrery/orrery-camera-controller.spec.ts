import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OrreryCameraController } from './orrery-camera-controller';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  ORRERY_CAMERA_TRANSITION_MS,
  ORRERY_PLANET_CAMERA_DISTANCE_FACTOR,
  PLANET_ORBITS,
} from './orrery-scene.config';

interface CameraHarness {
  readonly camera: THREE.PerspectiveCamera;
  readonly earth: THREE.Mesh;
  readonly select: (planetId: string | null) => void;
  readonly controller: OrreryCameraController;
}

function makeHarness(): CameraHarness {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(
    DEFAULT_ORRERY_CAMERA_CONFIG.position.x,
    DEFAULT_ORRERY_CAMERA_CONFIG.position.y,
    DEFAULT_ORRERY_CAMERA_CONFIG.position.z
  );
  const earth = new THREE.Mesh();
  earth.position.set(11, 0, 0);
  let selectedPlanetId: string | null = null;
  const controller = new OrreryCameraController(
    () => camera,
    () => selectedPlanetId,
    new Map([['earth', earth]])
  );
  return {
    camera,
    earth,
    select: (planetId) => {
      selectedPlanetId = planetId;
    },
    controller,
  };
}

describe('OrreryCameraController', () => {
  it('eases from overview to the selected planet in one second', () => {
    const harness = makeHarness();
    const overviewPosition = harness.camera.position.clone();
    harness.select('earth');

    harness.controller.update(0);
    expect(harness.camera.position.equals(overviewPosition)).toBe(true);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS / 2);
    expect(harness.camera.position.equals(overviewPosition)).toBe(false);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS);

    expect(harness.camera.position.distanceTo(harness.earth.position)).toBeCloseTo(
      PLANET_ORBITS['earth'].visualRadius * ORRERY_PLANET_CAMERA_DISTANCE_FACTOR
    );
  });

  it('tracks the selected planet after the transition', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS);
    const offset = harness.camera.position.clone().sub(harness.earth.position);

    harness.earth.position.set(0, 0, 11);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS + 16);

    expect(
      harness.camera.position.clone().sub(harness.earth.position).distanceTo(offset),
    ).toBeCloseTo(0);
  });

  it('returns to the exact overview camera after selection clears', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS);
    harness.select(null);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS * 2);

    expect(harness.camera.position.x).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.position.x);
    expect(harness.camera.position.y).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.position.y);
    expect(harness.camera.position.z).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.position.z);
  });
});
