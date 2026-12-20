import { describe, expect, it } from 'vitest';
import venus from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import { venusColonization } from '../../testing/colonization-test-data';
import { parsePocGeographyMap } from '../../models/colonization-poc-geography.validation';
import type { ColonizationPlanetDefinition } from '../../models/colonization.model';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { controlledOceanProgress, deriveOceanRegionGeography } from './colonization-ocean-geography';

describe('controlled ocean baseline continuity', () => {
  it.each([48, 52])('keeps existing artwork unchanged when a %i%% import cap is committed', cap => {
    const water = { capPercent: cap, initialCoveragePercent: 10,
      initialVolumeKm3: 20, targetVolumeKm3: 100 };
    expect(controlledOceanProgress(water, 20)).toBeCloseTo(10 / 50);
    expect(controlledOceanProgress(water, 70)).toBeCloseTo(0.6);
    expect(controlledOceanProgress(water, 120)).toBe(1);
    const map = parsePocGeographyMap(venus, venusColonization as unknown as ColonizationPlanetDefinition);
    const before = { map, terraforming: undefined, coveragePercent: 10, impactComplete: false };
    const after = { ...before, terraforming: makeTerraformingState({
      planetId: 'venus', controlledWater: water, waterLevelKm3: 20,
    }) };
    expect(deriveOceanRegionGeography(after, 'venus_aphrodite_basin'))
      .toEqual(deriveOceanRegionGeography(before, 'venus_aphrodite_basin'));
  });

  it('keeps a fully revealed baseline when existing coverage exceeds the 50 percent artwork tier', () => {
    const water = { capPercent: 52, initialCoveragePercent: 51,
      initialVolumeKm3: 20, targetVolumeKm3: 100 };
    expect(controlledOceanProgress(water, 20)).toBe(1);
    expect(controlledOceanProgress(water, 120)).toBe(1);
  });
});
