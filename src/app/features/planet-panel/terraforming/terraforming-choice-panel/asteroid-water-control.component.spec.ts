import type { AsteroidWaterConfig } from '@app/core/models';
import { describe, expect, it } from 'vitest';
import { buildAsteroidWaterProjection } from './asteroid-water-control.component';

const config: AsteroidWaterConfig = {
  transitYears: 8,
  mineralCostPerUnit: 50,
  waterTargetKm3: 1_000,
  waterCapKm3: 2_700,
  waterCoveragePercentAtTarget: 30,
  controlledCoverageCap: { min: 48, max: 52 },
  boostSteps: [7, 14, 28],
};

describe('asteroid water controls', () => {
  it('projects committed water, transit, arrival, cap, and ocean coverage', () => {
    const water = { capPercent: 52, initialCoveragePercent: 8, initialVolumeKm3: 0, targetVolumeKm3: 1000 };
    expect(buildAsteroidWaterProjection(200, 300, 2150, config, water, 16)).toEqual({
      committed: 500,
      inTransit: 300,
      nextArrivalYear: 2158,
      remainingCap: 500,
      projectedOceanCoverage: 30,
      capPercent: 52,
      availableCapRange: null,
    });
  });

  it('caps projected coverage at the authored target while preserving remaining capacity', () => {
    const water = { capPercent: 48, initialCoveragePercent: 8, initialVolumeKm3: 0, targetVolumeKm3: 1000 };
    expect(buildAsteroidWaterProjection(900, 100, 2200, config, water, 44)).toEqual({
      committed: 1_000,
      inTransit: 100,
      nextArrivalYear: 2208,
      remainingCap: 0,
      projectedOceanCoverage: 48,
      capPercent: 48,
      availableCapRange: null,
    });
  });

  it('shows only caps above existing oceans and disables orders if none remain', () => {
    expect(buildAsteroidWaterProjection(0, 0, 2200, config, null, 50.2))
      .toMatchObject({ remainingCap: 1000, availableCapRange: { min: 51, max: 52 } });
    expect(buildAsteroidWaterProjection(0, 0, 2200, config, null, 52))
      .toMatchObject({ remainingCap: 0, availableCapRange: null });
  });
});
