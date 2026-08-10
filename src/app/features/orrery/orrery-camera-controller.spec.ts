import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  getVisibleViewportSize,
  OrreryCameraController,
  resolveOrreryZoomEasing,
} from './orrery-camera-controller';
import { getPlanetFocusViewConfig } from './orrery-focus.config';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  ORRERY_CAMERA_TRANSITION_MS,
  ORRERY_PLANET_CAMERA_DISTANCE_FACTOR,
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
    DEFAULT_ORRERY_CAMERA_CONFIG.position.x,
    DEFAULT_ORRERY_CAMERA_CONFIG.position.y,
    DEFAULT_ORRERY_CAMERA_CONFIG.position.z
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

describe('OrreryCameraController', () => {
  it('uses cubic-bezier(0.65, 0, 0.35, 1) for zoom timing', () => {
    expect(resolveOrreryZoomEasing(0)).toBe(0);
    expect(resolveOrreryZoomEasing(0.25)).toBeCloseTo(0.0707967);
    expect(resolveOrreryZoomEasing(0.5)).toBeCloseTo(0.5);
    expect(resolveOrreryZoomEasing(0.75)).toBeCloseTo(0.9292033);
    expect(resolveOrreryZoomEasing(1)).toBe(1);
  });

  it('derives focus offsets from responsive viewport dimensions', () => {
    const camera = new THREE.PerspectiveCamera(60, 16 / 9);
    const wideViewport = getVisibleViewportSize(camera, 4);
    camera.aspect = 9 / 16;
    const tallViewport = getVisibleViewportSize(camera, 4);

    expect(wideViewport.height).toBeCloseTo(tallViewport.height);
    expect(wideViewport.width).toBeGreaterThan(tallViewport.width);
  });

  it('fits and centres the scene inside the UI-safe viewport', () => {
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
    expect(pixelX).toBeCloseTo(518);
    expect(pixelY).toBeCloseTo(308);
    expect(unprojectedCentre.distanceTo(worldCentre)).toBeCloseTo(0);
    expect(camera.fov).toBeGreaterThan(DEFAULT_ORRERY_CAMERA_CONFIG.fov);
  });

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
      (PLANET_ORBITS['earth'].visualRadius * ORRERY_PLANET_CAMERA_DISTANCE_FACTOR) /
        getPlanetFocusViewConfig('earth').zoom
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
      harness.camera.position.clone().sub(harness.earth.position).distanceTo(offset)
    ).toBeCloseTo(0);
  });

  it('views a selected moon from its far side and keeps its parent presented', () => {
    const camera = new THREE.PerspectiveCamera(60, 1);
    camera.position.set(0, 4, 8);
    const earth = new THREE.Mesh();
    earth.position.set(0, 0, 0);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.1));
    moon.position.set(1.35, 0, 0);
    moon.userData = { moonId: 'moon', parentId: 'earth' };
    let selectedId: string | null = 'moon';
    const controller = new OrreryCameraController(
      () => camera,
      () => selectedId,
      new Map([['earth', earth], ['moon', moon]]),
    );

    controller.update(0);
    const presented = controller.update(ORRERY_CAMERA_TRANSITION_MS);
    const cameraFromMoon = camera.position.clone().sub(moon.position).normalize();
    const moonFromEarth = moon.position.clone().sub(earth.position).normalize();

    expect(cameraFromMoon.dot(moonFromEarth)).toBeCloseTo(1);
    expect(camera.position.distanceTo(moon.position)).toBeGreaterThan(3);
    expect(presented).toEqual(['moon', 'earth']);
    selectedId = null;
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

  it('keeps the outgoing planet presented until zoom-out reaches overview', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS);
    harness.select(null);

    expect(harness.controller.update(ORRERY_CAMERA_TRANSITION_MS + 100)).toEqual(['earth']);
    expect(harness.controller.update(ORRERY_CAMERA_TRANSITION_MS * 1.5 + 100))
      .toEqual(['earth']);
    expect(harness.controller.update(ORRERY_CAMERA_TRANSITION_MS * 2 + 100))
      .toEqual(['earth']);
    expect(harness.controller.update(ORRERY_CAMERA_TRANSITION_MS * 2 + 116)).toEqual([]);
  });

  it('slides the next menu planet in from the right while the old planet exits left', () => {
    const harness = makeHarness();
    harness.select('earth');
    harness.controller.update(0);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS);
    harness.select('mars');

    const presented = harness.controller.update(ORRERY_CAMERA_TRANSITION_MS + 100);
    harness.camera.updateMatrixWorld();
    const earthStart = harness.earth.position.clone().project(harness.camera);
    const marsStart = harness.mars.position.clone().project(harness.camera);
    harness.controller.update(ORRERY_CAMERA_TRANSITION_MS * 1.5 + 100);
    harness.camera.updateMatrixWorld();
    const earthMiddle = harness.earth.position.clone().project(harness.camera);
    const marsMiddle = harness.mars.position.clone().project(harness.camera);

    expect(presented).toEqual(['earth', 'mars']);
    expect(earthStart.x).toBeCloseTo(getPlanetFocusViewConfig('earth').offsetX * 2);
    expect(marsStart.x).toBeGreaterThan(1);
    expect(earthMiddle.x).toBeLessThan(earthStart.x);
    expect(marsMiddle.x).toBeLessThan(marsStart.x);
  });
});
