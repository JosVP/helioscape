import type { MoonData } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import { OrreryMoonTransitLabels } from './orrery-moon-transit-labels';
import type { OrreryMoonObject } from './orrery-scene.types';

describe('OrreryMoonTransitLabels', () => {
  it('uses the moon name, fades in, and moves the label opposite its motion', () => {
    const { labels, moon } = createHarness(500);
    moon.mesh.position.set(-2, 0, 0);
    labels.update({ missions: { europa: { status: 'in_transit' } }, timestampMs: 100 });
    moon.mesh.position.set(-1, 0, 0);
    labels.update({ missions: { europa: { status: 'in_transit' } }, timestampMs: 600 });

    const tooltip = labels.views()[0];
    expect(tooltip?.label).toBe('Europa');
    expect(tooltip?.opacity).toBe(1);
    expect(tooltip?.tooltipX).toBeLessThan(tooltip?.moonX ?? 0);
    expect(tooltip?.tooltipY).toBeLessThan(tooltip?.moonY ?? 0);
    expect(tooltip?.lineAngle).toBeLessThan(0);
    const connectorOffset = Math.hypot((tooltip?.lineX ?? 0) - (tooltip?.moonX ?? 0),
      (tooltip?.lineY ?? 0) - (tooltip?.moonY ?? 0));
    expect(connectorOffset).toBeGreaterThanOrEqual(9);
    expect(connectorOffset).toBeLessThanOrEqual(12);
  });

  it('keeps the tooltip within the viewport and flips it left near the right edge', () => {
    const { labels, moon } = createHarness(240);
    moon.mesh.position.set(9, 0, 0);
    labels.update({ missions: { europa: { status: 'in_transit' } }, timestampMs: 0 });

    const tooltip = labels.views()[0];
    expect(tooltip?.tooltipX).toBeGreaterThanOrEqual(8);
    expect((tooltip?.tooltipX ?? 0) + (tooltip?.tooltipWidth ?? 0)).toBeLessThanOrEqual(232);
    expect(tooltip?.tooltipX).toBeLessThan(tooltip?.moonX ?? 0);
    expect(tooltip?.tooltipY).toBeLessThan(tooltip?.moonY ?? 0);
  });

  it('moves the tooltip back to the right when the moon has room while travelling left', () => {
    const { labels, moon } = createHarness(500);
    moon.mesh.position.set(9, 0, 0);
    labels.update({ missions: { europa: { status: 'in_transit' } }, timestampMs: 0 });
    moon.mesh.position.set(0, 0, 0);
    labels.update({ missions: { europa: { status: 'in_transit' } }, timestampMs: 16 });

    const tooltip = labels.views()[0];
    expect(tooltip?.tooltipX).toBeGreaterThan(tooltip?.moonX ?? 0);
    expect(tooltip?.tooltipY).toBeLessThan(tooltip?.moonY ?? 0);
  });
});

function createHarness(width: number): { labels: OrreryMoonTransitLabels; moon: OrreryMoonObject } {
  const collections = createOrreryPlanetCollections();
  const moon = createMoon();
  collections.moons.set('europa', moon);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return {
    labels: new OrreryMoonTransitLabels([europaDefinition], collections, () => camera,
      () => ({ width, height: 120 } as DOMRect)),
    moon,
  };
}

function createMoon(): OrreryMoonObject {
  return {
    id: 'europa', nativeParentId: 'jupiter', parentId: 'jupiter',
    nativeOrreryPosition: new THREE.Vector3(), mesh: new THREE.Mesh(), hitArea: new THREE.Mesh(),
    orbit: new THREE.Mesh(),
    transitTrail: new THREE.Line(new THREE.BufferGeometry(), new THREE.ShaderMaterial()),
    transitStartPosition: null, transitEndPosition: null,
    orbitSpeed: 0, rotationSpeed: 0, axialTiltDegrees: 0, angle: 0, rotationAngle: 0,
  };
}

const europaDefinition = { id: 'europa', displayName: 'Europa' } as MoonData;
