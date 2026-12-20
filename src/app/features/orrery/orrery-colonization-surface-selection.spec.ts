import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, SettlementDevelopmentStage,
  OrdinarySettlementRecord } from '@app/core/models';
import { findSurfaceProjection, getColonizationSurfaceSignature, getColonizationSurfaceYearValues,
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
    const descriptor = selectColonizationSurfaceDescriptor(region, settlement(stage), stage,
      findSurfaceProjection(region, 'mars_phase_4_water'));
    expect(descriptor.footprintScale).toBe(scale);
    expect(descriptor.infrastructureMarks).toBe(marks);
    expect(descriptor.lightMarks).toBe(lights);
  });

  it('selects character from projection, authored traits, stage, and conservation', () => {
    const arcadia = definition.regions.find((region) => region.id === 'mars_arcadia');
    if (!arcadia) throw new Error('Arcadia fixture missing');
    const pioneer = selectColonizationSurfaceDescriptor(arcadia, settlement('pioneer'), 'pioneer',
      findSurfaceProjection(arcadia, 'mars_phase_4_water'));
    expect(pioneer.overlays).toEqual(['protected_edge']);
    const developed = selectColonizationSurfaceDescriptor(arcadia, settlement('developed'), 'developed',
      findSurfaceProjection(arcadia, 'mars_phase_4_water'));
    expect(developed.overlays).toEqual(['agricultural', 'protected_edge', 'transport']);
    const dense = selectColonizationSurfaceDescriptor(arcadia, settlement('highly_developed'),
      'highly_developed',
      findSurfaceProjection(arcadia, 'mars_phase_4_water'));
    expect(dense.overlays).toContain('dense');
  });

  it('derives bounded reveal and logarithmic light values from population and year', () => {
    const first = getColonizationSurfaceYearValues(2040, 2046, 100_000);
    expect(first).toEqual(getColonizationSurfaceYearValues(2040, 2046, 100_000));
    expect(first.reveal).toBeGreaterThanOrEqual(0.35);
    expect(first.reveal).toBeLessThanOrEqual(1);
    expect(first.lightIntensity).toBeGreaterThan(0);
    expect(getColonizationSurfaceYearValues(2040, 2046, 100_001).lightIntensity)
      .toBeGreaterThan(first.lightIntensity);
    expect(getColonizationSurfaceYearValues(2040, 2046, 0).lightIntensity).toBe(0);
    expect(getColonizationSurfaceYearValues(2040, 2090, 100_000).reveal).toBe(1);
    expect(getColonizationSurfaceYearValues(2040, 2030, 100_000).reveal).toBe(0.35);
  });

  it('recreates the exact descriptor after a JSON save/load round trip', () => {
    const region = definition.regions[0];
    const saved = JSON.stringify(settlement('developed'));
    const loaded = JSON.parse(saved) as OrdinarySettlementRecord;
    const projection = findSurfaceProjection(region, 'mars_phase_4_water');
    expect(selectColonizationSurfaceDescriptor(region, loaded, 'developed', projection))
      .toEqual(selectColonizationSurfaceDescriptor(region, settlement('developed'), 'developed', projection));
  });

  it('invalidates surface geometry when the geographic anchor changes', () => {
    const descriptor = selectColonizationSurfaceDescriptor(
      definition.regions[0], settlement('pioneer'), 'pioneer', null);
    const moved = { ...descriptor, coordinates: { ...descriptor.coordinates,
      longitude: descriptor.coordinates.longitude + 1 } };
    expect(getColonizationSurfaceSignature(moved))
      .not.toBe(getColonizationSurfaceSignature(descriptor));
  });
});

function settlement(stage: SettlementDevelopmentStage): OrdinarySettlementRecord {
  const population = stage === 'pioneer' ? 50_000 : stage === 'established' ? 100_000
    : stage === 'developed' ? 500_000 : 2_000_000;
  return { kind: 'ordinary', id: 'settlement-a', name: 'A', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    foundedYear: 2040, population, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
