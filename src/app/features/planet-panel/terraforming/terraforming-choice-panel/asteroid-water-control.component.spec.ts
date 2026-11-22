import type { AsteroidWaterConfig } from '@app/core/models';
import { describe, expect, it } from 'vitest';
import { buildAsteroidWaterProjection } from './asteroid-water-control.component';

const config: AsteroidWaterConfig = {
  transitYears: 8,
  mineralCostPerUnit: 50,
  waterTargetKm3: 1_000,
  waterCapKm3: 2_700,
  waterCoveragePercentAtTarget: 30,
  boostSteps: [7, 14, 28],
};

describe('asteroid water controls', () => {
  it('projects committed water, transit, arrival, cap, and ocean coverage', () => {
    expect(buildAsteroidWaterProjection(200, 300, 2150, config)).toEqual({
      committed: 500,
      inTransit: 300,
      nextArrivalYear: 2158,
      remainingCap: 2_200,
      projectedOceanCoverage: 15,
    });
  });

  it('caps projected coverage at the authored target while preserving remaining capacity', () => {
    expect(buildAsteroidWaterProjection(900, 600, 2200, config)).toEqual({
      committed: 1_500,
      inTransit: 600,
      nextArrivalYear: 2208,
      remainingCap: 1_200,
      projectedOceanCoverage: 30,
    });
  });
});
