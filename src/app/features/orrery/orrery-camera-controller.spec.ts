import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  getVisibleViewportSize,
  OrreryCameraController,
} from './orrery-camera-controller';
import { resolveStandardMotionEasing, STANDARD_MOTION_DURATION_MS }
  from '@app/shared/config/motion.config';
import { getPlanetFocusViewConfig } from './orrery-focus.config';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  ORRERY_PLANET_CAMERA_DISTANCE_FACTOR,
  ORRERY_SUN_RADIUS,
  PLANET_ORBITS,
} from './orrery-scene.config';
import { resolveOrrerySafeFrame } from './orrery-camera-math';
import { updateCameraAspect } from './orrery-scene-core';

interface CameraHarness {
  readonly camera: THREE.PerspectiveCamera;
  readonly earth: THREE.Mesh;
  readonly mars: THREE.Mesh;
  readonly select: (planetId: string | null) => void;
  readonly controller: OrreryCameraController;
}

function makeHarness(): CameraHarness {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(
    DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.x,
    DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.y,
    DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.z
  );
  const earth = new THREE.Mesh();
  earth.position.set(11, 0, 0);
  const mars = new THREE.Mesh();
  mars.position.set(0, 0, 15.8);
  let selectedPlanetId: string | null = null;
  const controller = new OrreryCameraController(
    () => camera,
    () => selectedPlanetId,
    new Map([['earth', earth], ['mars', mars]])
  );
  return {
    camera,
    earth,
    mars,
    select: (planetId) => {
      selectedPlanetId = planetId;
    },
    controller,
  };
}

function getConfiguredFocusNdc(): THREE.Vector2 {
  return new THREE.Vector2(
    DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.x * 2 - 1,
    1 - DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.y * 2,
  );
}

describe('OrreryCameraController', () => {
  it('uses cubic-bezier(0.65, 0, 0.35, 1) for zoom timing', () => {
    expect(resolveStandardMotionEasing(0)).toBe(0);
    expect(resolveStandardMotionEasing(0.25)).toBeCloseTo(0.0707967);
    expect(resolveStandardMotionEasing(0.5)).toBeCloseTo(0.5);
    expect(resolveStandardMotionEasing(0.75)).toBeCloseTo(0.9292033);
    expect(resolveStandardMotionEasing(1)).toBe(1);
  });

  it('derives focus offsets from responsive viewport dimensions', () => {
    const camera = new THREE.PerspectiveCamera(60, 16 / 9);
    const wideViewport = getVisibleViewportSize(camera, 4);
    camera.aspect = 9 / 16;
    const tallViewport = getVisibleViewportSize(camera, 4);

    expect(wideViewport.height).toBeCloseTo(tallViewport.height);
    expect(wideViewport.width).toBeGreaterThan(tallViewport.width);
  });

  it('uses the same panel focus size for inner and outer planets', () => {
    const innerZoom = getPlanetFocusViewConfig('earth').zoom;

    expect(getPlanetFocusViewConfig('jupiter').zoom).toBe(innerZoom);
    expect(getPlanetFocusViewConfig('saturn').zoom).toBe(innerZoom);
    expect(getPlanetFocusViewConfig('uranus').zoom).toBe(innerZoom);
    expect(getPlanetFocusViewConfig('neptune').zoom).toBe(innerZoom);
  });

  it('fits UI-safe dimensions without shifting the canvas centre', () => {
    const viewport = { width: 900, height: 600 };
    const insets = { top: 104, right: 0, bottom: 88, left: 136 };
    const safeFrame = resolveOrrerySafeFrame(viewport, insets);
    const camera = new THREE.PerspectiveCamera();

    updateCameraAspect(camera, viewport.width / viewport.height, safeFrame);
    const worldCentre = new THREE.Vector3(0, 0, -10);
    const projectedCentre = worldCentre.clone().project(camera);
    const unprojectedCentre = projectedCentre.clone().unproject(camera);
    const pixelX = ((projectedCentre.x + 1) / 2) * viewport.width;
    const pixelY = ((1 - projectedCentre.y) / 2) * viewport.height;

    expect(safeFrame.widthRatio).toBeCloseTo(764 / 900);
    expect(safeFrame.heightRatio).toBeCloseTo(408 / 600);
    expect(pixelX).toBeCloseTo(viewport.width / 2);
    expect(pixelY).toBeCloseTo(viewport.height / 2);
    expect(unprojectedCentre.distanceTo(worldCentre)).toBeCloseTo(0);
    expect(camera.fov).toBeGreaterThan(DEFAULT_ORRERY_CAMERA_CONFIG.fov);
  });

  it('eases from overview to the selected planet in one second', () => {
    const harness = makeHarness();
    const overviewPosition = harness.camera.position.clone();
    harness.select('earth');

    harness.controller.update(0);
    expect(harness.camera.position.equals(overviewPosition)).toBe(true);
    harness.controller.update(STANDARD_MOTION_DURATION_MS / 2);
    expect(harness.camera.position.equals(overviewPosition)).toBe(false);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    harness.camera.updateMatrixWorld();
    const projectedEarth = harness.earth.position.clone().project(harness.camera);
    const focusNdc = getConfiguredFocusNdc();

    expect(projectedEarth.x).toBeCloseTo(focusNdc.x);
    expect(projectedEarth.y).toBeCloseTo(focusNdc.y);
    const expectedDirection = new THREE.Vector3(
      -DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.cameraAngle.x,
      -DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.cameraAngle.y,
      -DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.cameraAngle.z,
    ).normalize();
    expect(harness.camera.getWorldDirection(new THREE.Vector3()).distanceTo(expectedDirection))
      .toBeCloseTo(0);
  });

  it('focuses the Sun without requiring a planet mesh', () => {
    const harness = makeHarness();
    harness.select('sun');

    harness.controller.update(0);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    harness.camera.updateMatrixWorld();
    const projectedSun = new THREE.Vector3(0, 0, 0).project(harness.camera);
    const focusNdc = getConfiguredFocusNdc();

    expect(projectedSun.x).toBeCloseTo(focusNdc.x);
    expect(projectedSun.y).toBeCloseTo(focusNdc.y);
    expect(harness.controller.isFocusSettled('sun')).toBe(true);
  });

  it('tracks the selected planet after the transition', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    const offset = harness.camera.position.clone().sub(harness.earth.position);

    harness.earth.position.set(0, 0, 11);
    harness.controller.update(STANDARD_MOTION_DURATION_MS + 16);

    expect(
      harness.camera.position.clone().sub(harness.earth.position).distanceTo(offset)
    ).toBeCloseTo(0);
  });

  it('returns to the exact overview camera after selection clears', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    harness.select(null);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    harness.controller.update(STANDARD_MOTION_DURATION_MS * 2);

    const cameraAngle = DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle;
    expect(harness.camera.position.x).toBeCloseTo(cameraAngle.x);
    expect(harness.camera.position.y).toBeCloseTo(cameraAngle.y);
    expect(harness.camera.position.z).toBeCloseTo(cameraAngle.z);
  });

  it('keeps the outgoing planet presented until zoom-out reaches overview', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    harness.select(null);

    expect(harness.controller.update(STANDARD_MOTION_DURATION_MS + 100).presentedBodyIds)
      .toEqual(['earth']);
    expect(harness.controller.update(STANDARD_MOTION_DURATION_MS * 1.5 + 100).presentedBodyIds)
      .toEqual(['earth']);
    expect(harness.controller.update(STANDARD_MOTION_DURATION_MS * 2 + 100).presentedBodyIds)
      .toEqual(['earth']);
    expect(harness.controller.update(STANDARD_MOTION_DURATION_MS * 2 + 116).presentedBodyIds)
      .toEqual([]);
  });

  it('slides the next menu planet in from the right while the old planet exits left', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(STANDARD_MOTION_DURATION_MS);
    harness.select('mars');

    const presented = harness.controller.update(STANDARD_MOTION_DURATION_MS + 100);
    harness.camera.updateMatrixWorld();
    const earthStart = harness.earth.position.clone().project(harness.camera);
    const marsStart = harness.mars.position.clone().project(harness.camera);
    harness.controller.update(STANDARD_MOTION_DURATION_MS * 1.5 + 100);
    harness.camera.updateMatrixWorld();
    const earthMiddle = harness.earth.position.clone().project(harness.camera);
    const marsMiddle = harness.mars.position.clone().project(harness.camera);

    expect(presented.presentedBodyIds).toEqual(['earth', 'mars']);
    expect(presented.carouselActive).toBe(true);
    expect(earthStart.x).toBeCloseTo(
      DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.x * 2 - 1,
    );
    expect(marsStart.x).toBeGreaterThan(1);
    expect(earthMiddle.x).toBeLessThan(earthStart.x);
    expect(marsMiddle.x).toBeLessThan(marsStart.x);
  });
});
