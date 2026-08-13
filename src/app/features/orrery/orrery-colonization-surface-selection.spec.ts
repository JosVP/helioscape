import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, SettlementDevelopmentStage,
  SettlementState } from '@app/core/models';
import { findSurfaceProjection, getColonizationSurfaceYearValues,
  selectColonizationSurfaceDescriptor } from './orrery-colonization-surface-selection';

const definition = marsJson as unknown as ColonizationPlanetDefinition;

describe('colonization surface visual selection', () => {
  it.each([
    ['pioneer', 0.42, 1, 1],
    ['established', 0.62, 2, 3],
    ['developed', 0.82, 3, 5],
    ['highly_developed', 1, 4, 8],
  ] as const)('maps %s to its reusable footprint stage', (stage, scale, marks, lights) => {
    const region = definition.regions[0];
    const descriptor = selectColonizationSurfaceDescriptor(region, settlement(stage),
      findSurfaceProjection(region, 'mars_phase_4_water'));
    expect(descriptor.footprintScale).toBe(scale);
    expect(descriptor.infrastructureMarks).toBe(marks);
    expect(descriptor.lightMarks).toBe(lights);
  });

  it('selects character from projection, authored traits, stage, and conservation', () => {
    const arcadia = definition.regions.find((region) => region.id === 'mars_arcadia');
    if (!arcadia) throw new Error('Arcadia fixture missing');
    const pioneer = selectColonizationSurfaceDescriptor(arcadia, settlement('pioneer'),
      findSurfaceProjection(arcadia, 'mars_phase_4_water'));
    expect(pioneer.overlays).toEqual(['protected_edge']);
    const developed = selectColonizationSurfaceDescriptor(arcadia, settlement('developed'),
      findSurfaceProjection(arcadia, 'mars_phase_4_water'));
    expect(developed.overlays).toEqual(['agricultural', 'protected_edge', 'transport']);
    const dense = selectColonizationSurfaceDescriptor(arcadia, settlement('highly_developed'),
      findSurfaceProjection(arcadia, 'mars_phase_4_water'));
    expect(dense.overlays).toContain('dense');
  });

  it('derives bounded reveal and repeatable light values only from saved facts and year', () => {
    const first = getColonizationSurfaceYearValues('developed', 2040, 2046, 'settlement-a');
    expect(first).toEqual(getColonizationSurfaceYearValues('developed', 2040, 2046, 'settlement-a'));
    expect(first.reveal).toBeGreaterThanOrEqual(0.35);
    expect(first.reveal).toBeLessThanOrEqual(1);
    expect(first.lightIntensity).toBeGreaterThanOrEqual(0.72);
    expect(first.lightIntensity).toBeLessThanOrEqual(1);
    expect(getColonizationSurfaceYearValues('developed', 2040, 2090, 'settlement-a').reveal).toBe(1);
    expect(getColonizationSurfaceYearValues('developed', 2040, 2030, 'settlement-a').reveal).toBe(0.35);
  });

  it('recreates the exact descriptor after a JSON save/load round trip', () => {
    const region = definition.regions[0];
    const saved = JSON.stringify(settlement('developed'));
    const loaded = JSON.parse(saved) as SettlementState;
    const projection = findSurfaceProjection(region, 'mars_phase_4_water');
    expect(selectColonizationSurfaceDescriptor(region, loaded, projection))
      .toEqual(selectColonizationSurfaceDescriptor(region, settlement('developed'), projection));
  });
});

function settlement(stage: SettlementDevelopmentStage): SettlementState {
  return { id: 'settlement-a', name: 'A', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2040, population: 1_000_000,
    growthAnchorPopulation: 1_000_000, growthAnchorYear: 2040, developmentStage: stage,
    completedDevelopmentInvestments: 3,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    identityTags: [], isCapital: false, cloudCityState: null, transitionState: null };
}
