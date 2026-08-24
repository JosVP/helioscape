import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  fitOrreryAtmosphereToSilhouette,
  placeOrreryAtmosphereAtFrontDepth,
  resolveOrreryAtmosphereOpacity,
  resolveOrreryAtmosphereRotation,
} from './orrery-atmosphere-frame';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';
import { ATMOSPHERE_BOX_SHADOWS } from './orrery-atmosphere-texture';

describe('resolveOrreryAtmosphereOpacity', () => {
  it('keeps the default Earth glow strong without unbounded gain', () => {
    const opacity = resolveOrreryAtmosphereOpacity(0.85, 4, 1);

    expect(opacity).toBeGreaterThan(0.98);
    expect(opacity).toBeLessThan(1);
  });

  it('scales with pressure and keeps gain bounded', () => {
    expect(resolveOrreryAtmosphereOpacity(2, 100, 100)).toBeLessThanOrEqual(1.25);
    expect(resolveOrreryAtmosphereOpacity(0.85, 4, 0.25)).toBeLessThan(
      resolveOrreryAtmosphereOpacity(0.85, 4, 1)
    );
    expect(resolveOrreryAtmosphereOpacity(0.85, 4, 0)).toBe(0);
  });

  it('keeps the thin Martian atmosphere subtle but visible', () => {
    const opacity = resolveOrreryAtmosphereOpacity(0.28, 4, 0.006);

    expect(opacity).toBeGreaterThan(0.11);
    expect(opacity).toBeLessThan(0.12);
  });
});

describe('resolveOrreryAtmosphereRotation', () => {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  it('turns the authored texture top toward the Sun in camera space', () => {
    expect(resolveOrreryAtmosphereRotation(0, 1, camera)).toBeCloseTo(0);
    expect(resolveOrreryAtmosphereRotation(1, 0, camera)).toBeCloseTo(Math.PI / 2);
  });

  it('is stable when the Sun is behind the focused camera', () => {
    const first = resolveOrreryAtmosphereRotation(10.8, -2.1, camera);
    const second = resolveOrreryAtmosphereRotation(10.82, -2, camera);
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    if (first === null || second === null) return;
    const delta = Math.atan2(Math.sin(second - first), Math.cos(second - first));
    expect(Math.abs(delta)).toBeLessThan(0.1);
  });
});

describe('placeOrreryAtmosphereAtFrontDepth', () => {
  it('moves a perspective glow to the sphere front without changing its projected center', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.updateMatrixWorld();
    const position = new THREE.Vector3(-1, 0.5, -10);
    const projectedCenter = position.clone().project(camera);

    const scale = placeOrreryAtmosphereAtFrontDepth(camera, 2, position);

    expect(camera.position.distanceTo(position)).toBeCloseTo(Math.sqrt(101.25) - 2);
    expect(scale).toBeCloseTo((Math.sqrt(101.25) - 2) / Math.sqrt(101.25));
    expect(position.clone().project(camera).x).toBeCloseTo(projectedCenter.x);
    expect(position.clone().project(camera).y).toBeCloseTo(projectedCenter.y);
  });

  it('moves an orthographic glow toward the camera without changing its scale', () => {
    const camera = new THREE.OrthographicCamera(-5, 5, 5, -5);
    camera.position.set(0, 10, 0);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const position = new THREE.Vector3(2, 0, 3);
    const projectedCenter = position.clone().project(camera);

    const scale = placeOrreryAtmosphereAtFrontDepth(camera, 1, position);

    expect(scale).toBe(1);
    expect(position.y).toBeCloseTo(1);
    expect(position.clone().project(camera).x).toBeCloseTo(projectedCenter.x);
    expect(position.clone().project(camera).y).toBeCloseTo(projectedCenter.y);
  });
});

describe('fitOrreryAtmosphereToSilhouette', () => {
  it('enlarges and recenters an off-axis perspective atmosphere', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.updateMatrixWorld();
    const position = new THREE.Vector3(-1, 0.5, -6.5);

    const fit = fitOrreryAtmosphereToSilhouette(camera, 1, position);

    expect(fit.scale).toBeCloseTo(2.5 * (6.5 / Math.sqrt(6.5 ** 2 - 1)));
    expect(fit.radialStretch).toBeCloseTo(Math.sqrt(1 + 1.25 / (6.5 ** 2 - 1)));
    expect(fit.radialAngle).toBeCloseTo(Math.atan2(0.5, -1));
    expect(position.x).toBeLessThan(-1);
    expect(position.y).toBeGreaterThan(0.5);
    expect(position.z).toBeCloseTo(-6.5);
  });

  it('keeps orthographic atmosphere size and center unchanged', () => {
    const camera = new THREE.OrthographicCamera();
    const position = new THREE.Vector3(-1, 0.5, -6.5);

    const fit = fitOrreryAtmosphereToSilhouette(camera, 1, position);

    expect(fit).toEqual({
      scale: ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale,
      radialStretch: 1,
      radialAngle: 0,
    });
    expect(position.toArray()).toEqual([-1, 0.5, -6.5]);
  });

  it('does not stretch a sphere on the camera optical axis', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.updateMatrixWorld();

    const fit = fitOrreryAtmosphereToSilhouette(camera, 2, new THREE.Vector3(0, 0, -10));

    expect(fit.radialStretch).toBe(1);
  });
});

describe('atmosphere canvas shadows', () => {
  it('retains only the bright authored CSS inset and outset layers', () => {
    expect(ATMOSPHERE_BOX_SHADOWS).toEqual([
      { inset: true, offsetY: 14, blur: 15, spread: -4, opacity: 0.85 },
      { inset: true, offsetY: 35, blur: 40, spread: -10, opacity: 0.6 },
      { inset: false, offsetY: -10, blur: 30, spread: 2, opacity: 0.4 },
    ]);
  });
});
