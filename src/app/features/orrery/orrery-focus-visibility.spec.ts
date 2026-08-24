import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyOrreryFocusVisibility, OrreryFocusFadeController,
  OrreryOpacityTransitionController } from './orrery-focus-visibility';
import { ORRERY_BODY_FADE_MS } from './orrery-scene.config';
import type { OrreryPlanetMaterial } from './orrery-scene.types';

describe('OrreryFocusFadeController', () => {
  it('fades hidden bodies out and back in over 500ms', () => {
    const controller = new OrreryFocusFadeController();

    expect(controller.update(null, 0)).toBe(1);
    expect(controller.update('earth', 100)).toBe(1);
    expect(controller.update('earth', 100 + ORRERY_BODY_FADE_MS / 2)).toBeCloseTo(0.5);
    expect(controller.update('earth', 100 + ORRERY_BODY_FADE_MS)).toBe(0);
    expect(controller.update(null, 600)).toBe(0);
    expect(controller.update(null, 600 + ORRERY_BODY_FADE_MS / 2)).toBeCloseTo(0.5);
    expect(controller.update(null, 600 + ORRERY_BODY_FADE_MS)).toBe(1);
  });
});

describe('OrreryOpacityTransitionController', () => {
  it('uses the standard easing while fading colonization details', () => {
    const controller = new OrreryOpacityTransitionController();

    expect(controller.update(0, 100, ORRERY_BODY_FADE_MS)).toBe(1);
    expect(controller.update(0, 100 + ORRERY_BODY_FADE_MS / 4, ORRERY_BODY_FADE_MS))
      .toBeCloseTo(0.9292033);
    expect(controller.update(0, 100 + ORRERY_BODY_FADE_MS, ORRERY_BODY_FADE_MS)).toBe(0);
  });
});

describe('applyOrreryFocusVisibility', () => {
  it('hides ambient belt batches while a body is focused', () => {
    const scene = new THREE.Scene();
    const belt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    belt.userData['interactionKind'] = 'ambient-belt';
    scene.add(belt);

    applyOrreryFocusVisibility(
      scene,
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      'earth',
      0,
      null,
      null
    );
    expect(belt.visible).toBe(false);

    applyOrreryFocusVisibility(
      scene,
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      null,
      1,
      null,
      null
    );
    expect(belt.visible).toBe(true);
  });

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
      'earth',
      0,
      null,
      null
    );

    expect(mars.visible).toBe(false);
    expect(sun.visible).toBe(false);
  });

  it('keeps an outgoing zoom planet opaque after selection clears', () => {
    const scene = new THREE.Scene();
    const earth = new THREE.Mesh();
    const earthMaterial = createPlanetMaterial();

    applyOrreryFocusVisibility(
      scene,
      new Map([['earth', earth]]),
      new Map(),
      new Map([['earth', earthMaterial]]),
      new Map(),
      null,
      0.2,
      null,
      null,
      ['earth']
    );

    expect(earth.visible).toBe(true);
    expect(earthMaterial.uniforms.uFocusOpacity.value).toBe(1);
  });

  it('keeps Sun objects visible while hiding all planetary activity', () => {
    const scene = new THREE.Scene();
    const sun = new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshBasicMaterial());
    sun.name = 'orrery-sun';
    const shipments = new THREE.Group();
    shipments.name = 'orrery-shipments';
    const earth = new THREE.Mesh();
    const earthHitArea = new THREE.Mesh();
    scene.add(sun, shipments);

    applyOrreryFocusVisibility(
      scene,
      new Map([['earth', earth]]),
      new Map([['earth', earthHitArea]]),
      new Map([['earth', createPlanetMaterial()]]),
      new Map(),
      'sun',
      0,
      null,
      null,
    );

    expect(sun.visible).toBe(true);
    expect(earth.visible).toBe(false);
    expect(earthHitArea.visible).toBe(false);
    expect(shipments.visible).toBe(false);
  });

  it('keeps the Sun visible while defocusing from sun back to overview', () => {
    const scene = new THREE.Scene();
    const sunMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(), sunMaterial);
    sun.name = 'orrery-sun';
    scene.add(sun);

    applyOrreryFocusVisibility(
      scene,
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      'sun',
      0,
      null,
      null,
    );
    expect(sun.visible).toBe(true);
    expect(sunMaterial.opacity).toBe(1);

    applyOrreryFocusVisibility(
      scene,
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      null,
      0,
      null,
      null,
    );
    expect(sun.visible).toBe(true);
    expect(sunMaterial.opacity).toBe(1);

    applyOrreryFocusVisibility(
      scene,
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      null,
      1,
      null,
      null,
    );
    expect(sun.visible).toBe(true);
    expect(sunMaterial.opacity).toBe(1);
  });
});

function createPlanetMaterial(): OrreryPlanetMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uFocusOpacity: { value: 1 } },
  }) as OrreryPlanetMaterial;
}
