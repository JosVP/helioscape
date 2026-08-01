import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyOrreryFocusVisibility, OrreryFocusFadeController } from './orrery-focus-visibility';
import type { OrreryPlanetMaterial } from './orrery-scene.types';

describe('OrreryFocusFadeController', () => {
  it('fades hidden bodies out and back in over 500ms', () => {
    const controller = new OrreryFocusFadeController();

    expect(controller.update(null, 0)).toBe(1);
    expect(controller.update('earth', 100)).toBe(1);
    expect(controller.update('earth', 350)).toBeCloseTo(0.5);
    expect(controller.update('earth', 600)).toBe(0);
    expect(controller.update(null, 700)).toBe(0);
    expect(controller.update(null, 950)).toBeCloseTo(0.5);
    expect(controller.update(null, 1200)).toBe(1);
  });
});

describe('applyOrreryFocusVisibility', () => {
  it('keeps fading bodies rendered until their opacity reaches zero', () => {
    const scene = new THREE.Scene();
    const earth = new THREE.Mesh();
    const mars = new THREE.Mesh();
    const marsHitArea = new THREE.Mesh();
    const sunMaterial = new THREE.MeshBasicMaterial({ transparent: true });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(), sunMaterial);
    sun.name = 'orrery-sun';
    scene.add(sun);
    const earthMaterial = createPlanetMaterial();
    const marsMaterial = createPlanetMaterial();

    applyOrreryFocusVisibility(
      scene,
      new Map([
        ['earth', earth],
        ['mars', mars],
      ]),
      new Map([['mars', marsHitArea]]),
      new Map([
        ['earth', earthMaterial],
        ['mars', marsMaterial],
      ]),
      new Map(),
      new Map(),
      'earth',
      0.5,
      null,
      null
    );

    expect(earthMaterial.uniforms.uFocusOpacity?.value).toBe(1);
    expect(marsMaterial.uniforms.uFocusOpacity?.value).toBe(0.5);
    expect(mars.visible).toBe(true);
    expect(marsHitArea.visible).toBe(false);
    expect(sunMaterial.opacity).toBe(0.5);

    applyOrreryFocusVisibility(
      scene,
      new Map([
        ['earth', earth],
        ['mars', mars],
      ]),
      new Map([['mars', marsHitArea]]),
      new Map([
        ['earth', earthMaterial],
        ['mars', marsMaterial],
      ]),
      new Map(),
      new Map(),
      'earth',
      0,
      null,
      null
    );

    expect(mars.visible).toBe(false);
    expect(sun.visible).toBe(false);
  });
});

function createPlanetMaterial(): OrreryPlanetMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uFocusOpacity: { value: 1 } },
  }) as OrreryPlanetMaterial;
}
