import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { PlanetData, PlanetState, PlanetTerraformingState } from '@app/core/models';
import type { PocGeographyMap } from '@app/core/models/colonization-geography.model';
import { controlledOceanProgress, deriveOceanRegionGeography, isOceanGrowthVisible }
  from '@app/core/systems/colonization/colonization-ocean-geography';
import { geographicPositionToSphereUv } from '@app/features/orrery/orrery-region-mask-uv';
import mars from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venus from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import { updatePlanetOcean, type PlanetOceanTextureBinding } from './planet-ocean-rendering';
import type { PlanetSurfaceMaterial } from './planet-surface.types';
const textures: PlanetOceanTextureBinding = { request: vi.fn(() => true), reset: vi.fn() };

const water = { capPercent: 52, initialCoveragePercent: 10, initialVolumeKm3: 20, targetVolumeKm3: 100 };
const planet = (id: 'mars' | 'venus'): PlanetData => ({
  id, initialState: { waterCoveragePercent: 0 },
  visual: { layerTextures: { water: 'baseline', ocean40: '40', ocean50: '50', ocean60: '60', ocean70: '70' } },
} as unknown as PlanetData);
const material = (): PlanetSurfaceMaterial => new THREE.ShaderMaterial({ uniforms: {
  uOceanAtlas: { value: false }, uOceanBaseline: { value: false },
  uOceanFull: { value: false }, uHasWaterTexture: { value: false },
  uOceanPoints: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) },
} }) as PlanetSurfaceMaterial;

describe('saved ocean rendering', () => {
  it.each([[45, '40'], [52, '50'], [55, '50'], [65, '60'], [75, '70']])(
    'selects impact artwork for %i%%', (coverage, expected) => {
      const surface = material();
      updatePlanetOcean(surface, { planet: planet('venus'), state: { waterCoveragePercent: coverage } as PlanetState,
        terraforming: { venusOpeningDecision: 'europa_impact', controlledWater: null } as PlanetTerraformingState,
        impacted: true, geography: venus as unknown as PocGeographyMap }, textures);
      expect(textures.request).toHaveBeenLastCalledWith(surface, 'baseline', expected);
      expect(surface.uniforms.uOceanFull.value).toBe(true);
    });

  it('does not reveal an impact layer before impact', () => {
    const surface = material();
    updatePlanetOcean(surface, { planet: planet('venus'), state: undefined,
      terraforming: { venusOpeningDecision: 'europa_impact', controlledWater: null } as PlanetTerraformingState,
      impacted: false, geography: venus as unknown as PocGeographyMap }, textures);
    expect(surface.uniforms.uOceanFull.value).toBe(false);
    expect(surface.uniforms.uOceanPoints.value.every(point => point.w === 2)).toBe(true);
  });

  it('uses existing coverage before imports and keeps the same progress when a 50% cap is committed', () => {
    const surface = material();
    const frame = { planet: planet('mars'), state: { waterCoveragePercent: 10 } as PlanetState,
      terraforming: undefined, impacted: false, geography: mars as unknown as PocGeographyMap };
    updatePlanetOcean(surface, frame, textures);
    const before = surface.uniforms.uOceanPoints.value.map(point => point.clone());
    updatePlanetOcean(surface, { ...frame, terraforming: {
      controlledWater: { ...water, capPercent: 50 }, waterLevelKm3: water.initialVolumeKm3,
    } as PlanetTerraformingState }, textures);
    expect(surface.uniforms.uOceanPoints.value).toEqual(before);
    expect(surface.uniforms.uOceanBaseline.value).toBe(true);
  });

  it.each([mars, venus])('matches spherical gameplay reveal on $planetId', map => {
    const surface = material();
    const tf = { controlledWater: water, waterLevelKm3: 70 } as PlanetTerraformingState;
    updatePlanetOcean(surface, { planet: planet(map.planetId as 'mars' | 'venus'),
      state: undefined, terraforming: tf, impacted: false, geography: map as unknown as PocGeographyMap }, textures);
    expect(textures.request).toHaveBeenLastCalledWith(surface, 'baseline', '50');
    expect(surface.uniforms.uOceanBaseline.value).toBe(true);
    expect(surface.uniforms.uOceanFull.value).toBe(false);
    const progress = controlledOceanProgress(water, tf.waterLevelKm3);
    for (const lat of [-90, -60, 0, 30, 90]) {
      for (const lon of [-180, -125, 0, 80, 180]) {
        const latitude = THREE.MathUtils.degToRad(lat);
        const longitude = THREE.MathUtils.degToRad(lon);
        const position = new THREE.Vector3(Math.cos(latitude) * Math.cos(longitude),
          Math.sin(latitude), Math.cos(latitude) * Math.sin(longitude));
        const shaderVisible = surface.uniforms.uOceanPoints.value.some(point =>
          position.dot(new THREE.Vector3(point.x, point.y, point.z)) >= point.w);
        expect(shaderVisible).toBe(isOceanGrowthVisible(lon, lat, progress, map.oceanGrowthPoints));
      }
    }
  });

  it.each([mars, venus])('matches gameplay at every $planetId anchor during saved imports', map => {
    const geography = map as unknown as PocGeographyMap;
    const bands: Record<string, number> = map.oceanHeightBands;
    const surface = material();
    let visibleAnchors = 0;
    let hiddenAnchors = 0;
    for (const volume of [0, 20, 35, 55, 80, 110, 120]) {
      const savedWater = volume === 0
        ? { ...water, initialCoveragePercent: 0, initialVolumeKm3: 0 } : water;
      const tf = { controlledWater: savedWater, waterLevelKm3: volume } as PlanetTerraformingState;
      updatePlanetOcean(surface, { planet: planet(map.planetId as 'mars' | 'venus'),
        state: undefined, terraforming: tf, impacted: false, geography }, textures);
      for (const boundary of map.boundaries) {
        const [longitude, latitude] = boundary.interiorAnchor;
        const uv = geographicPositionToSphereUv(longitude, latitude);
        const lon = (((uv.u + 0.25) % 1) - 0.5) * 2 * Math.PI;
        const lat = (uv.v - 0.5) * Math.PI;
        const point = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat),
          Math.cos(lat) * Math.sin(lon));
        const revealed = surface.uniforms.uOceanPoints.value.some(item =>
          point.x * item.x + point.y * item.y + point.z * item.z >= item.w);
        const expected = deriveOceanRegionGeography(
          { map: geography, terraforming: tf, coveragePercent: 0, impactComplete: false }, boundary.regionId);
        expect(revealed && bands[boundary.regionId] <= 5,
          `${map.planetId}/${boundary.regionId}/volume ${volume}`).toBe(expected.localWaterPresent);
        if (bands[boundary.regionId] <= 5) {
          if (revealed) visibleAnchors += 1;
          else hiddenAnchors += 1;
        }
      }
    }
    expect(visibleAnchors).toBeGreaterThan(0);
    expect(hiddenAnchors).toBeGreaterThan(0);
  });
});
