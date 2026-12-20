import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';
import { getColonizationMarkerScale } from './orrery-colonization-population';
import { getColonizationNightFactor, updateColonizationNightLights }
  from './orrery-colonization-night-lights';

describe('population globe presentation', () => {
  it('scales markers continuously across tier boundaries', () => {
    for (const boundary of [100_000, 450_000, 1_500_000]) {
      expect(getColonizationMarkerScale(boundary)).toBeGreaterThan(
        getColonizationMarkerScale(boundary - 1));
      expect(getColonizationMarkerScale(boundary + 1)).toBeGreaterThan(
        getColonizationMarkerScale(boundary));
    }
    expect(() => getColonizationMarkerScale(-1)).toThrow('nonnegative and finite');
  });

  it('shows lights only on the night side and respects the planet lighting override', () => {
    expect(getColonizationNightFactor(-1, 0.1, -1)).toBe(1);
    expect(getColonizationNightFactor(1, 0.1, -1)).toBe(0);
    expect(getColonizationNightFactor(0, 0.1, -1)).toBeCloseTo(0.5);
    expect(getColonizationNightFactor(-1, 0.1, 1)).toBe(0);
    expect(getColonizationNightFactor(1, 0.1, 0)).toBe(1);
  });

  it('updates existing light material as the globe rotates without a game-year change', () => {
    const parent = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const group = new THREE.Group();
    group.position.set(0, 0, 1);
    parent.add(group);
    const lights = new THREE.PointsMaterial();
    const resource = { group, lightMaterials: [lights], lightIntensity: 0.6, reveal: 0.5 };
    const material = new THREE.ShaderMaterial({ uniforms: {
      uSunDirection: { value: new THREE.Vector3(0, 0, 1) },
      uTerminatorSoftness: { value: 0.1 },
      uLightingOverride: { value: -1 },
      uLightingEnabled: { value: true },
    } }) as PlanetSurfaceMaterial;
    const surfaces = new Map([['city', resource]]);
    updateColonizationNightLights(parent, material, surfaces);
    expect(lights.opacity).toBe(0);
    parent.rotation.y = Math.PI;
    updateColonizationNightLights(parent, material, surfaces);
    expect(lights.opacity).toBeCloseTo(0.3);
    lights.dispose();
    parent.geometry.dispose();
    parent.material.dispose();
    material.dispose();
  });
});
