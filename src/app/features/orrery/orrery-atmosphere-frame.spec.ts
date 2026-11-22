import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  fitOrreryAtmosphereToSilhouette,
  resolveOrreryAtmosphereOpacity,
  resolveOrreryAtmosphereRotation,
} from './orrery-atmosphere-frame';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';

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
    const opacity = resolveOrreryAtmosphereOpacity(0.5, 4, 0.006);

    expect(opacity).toBeGreaterThan(0.36);
    expect(opacity).toBeLessThan(0.37);
    expect(opacity).toBe(resolveOrreryAtmosphereOpacity(0.5, 4, 0.1));
    expect(resolveOrreryAtmosphereOpacity(0.5, 4, 0.01)).toBe(opacity);
    expect(resolveOrreryAtmosphereOpacity(0.5, 4, Number.MIN_VALUE)).toBe(opacity);
    expect(resolveOrreryAtmosphereOpacity(0.5, 4, -0.01)).toBe(0);
  });

  it('strengthens the Martian rim as pressure grows without giving airless worlds a halo', () => {
    const pressures = [0, 0.006, 0.1, 0.25, 1];
    const opacities = pressures.map((pressure) => resolveOrreryAtmosphereOpacity(0.5, 4, pressure));

    expect(opacities[0]).toBe(0);
    for (let index = 1; index < opacities.length; index += 1) {
      expect(opacities[index]).toBeGreaterThanOrEqual(opacities[index - 1]);
    }
    expect(opacities[3]).toBeGreaterThan(opacities[2]);
    expect(opacities[4]).toBeGreaterThan(opacities[3]);
    expect(resolveOrreryAtmosphereOpacity(0, 4, 1)).toBe(0);
    expect(resolveOrreryAtmosphereOpacity(0.85, 0, 1)).toBe(0);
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

describe('fitOrreryAtmosphereToSilhouette', () => {
  it('places an off-axis atmosphere on the sphere tangent contour', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.updateMatrixWorld();
    const position = new THREE.Vector3(-1, 0.5, -6.5);

    const scale = fitOrreryAtmosphereToSilhouette(camera, 1, position);

    const tangentFactor = 1 - 1 / (1 + 0.25 + 6.5 ** 2);
    expect(scale).toBeCloseTo(2.5 * Math.sqrt(tangentFactor));
    expect(position.x).toBeCloseTo(-tangentFactor);
    expect(position.y).toBeCloseTo(0.5 * tangentFactor);
    expect(position.z).toBeCloseTo(-6.5 * tangentFactor);
  });

  it('keeps orthographic atmosphere size and center unchanged', () => {
    const camera = new THREE.OrthographicCamera();
    const position = new THREE.Vector3(-1, 0.5, -6.5);

    const scale = fitOrreryAtmosphereToSilhouette(camera, 1, position);

    expect(scale).toBe(ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale);
    expect(position.toArray()).toEqual([-1, 0.5, -6.5]);
  });

  it('does not stretch a sphere on the camera optical axis', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.updateMatrixWorld();
    const position = new THREE.Vector3(0, 0, -10);

    const scale = fitOrreryAtmosphereToSilhouette(camera, 2, position);

    expect(scale).toBeCloseTo(2 * ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale * Math.sqrt(0.96));
    expect(position.toArray()).toEqual([0, 0, -9.6]);
  });
});

