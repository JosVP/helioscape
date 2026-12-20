import { describe, expect, it } from 'vitest';
import { ceilPopulationThreshold } from './colonization-population-math';
import { getOrdinarySettlementTier } from './colonization-tier';
import { authoredPopulationTuning, populationRegionSize, tierFixture } from './colonization-population-test-fixtures';

const decimalTuning = { softCapacityPerHabitabilityStar: 100,
  zeroHabitabilitySealedCapacity: authoredPopulationTuning.zeroHabitabilitySealedCapacity,
  regionSize: { relationship: 'square-root' as const, minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
  tierThresholds: { established: 0.07, developed: 0.14, highly_developed: 0.75 } };

describe('shortest-decimal population threshold ceiling', () => {
  it('ceilings are explicitly 7 and 14, not rounded binary products 8 and 15', () => {
    expect(ceilPopulationThreshold(1, 100, 0.07, 1)).toBe(7);
    expect(ceilPopulationThreshold(1, 100, 0.14, 1)).toBe(14);
  });

  for (const [population, tier] of [
    [6, 'pioneer'], [7, 'established'], [8, 'established'],
    [13, 'established'], [14, 'developed'], [15, 'developed'],
  ] as const) {
    it(`promotes decimal thresholds below/exact/above at ${population}`, () => {
      expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: 1,
        population, populationTuning: decimalTuning })).toMatchObject({ status: 'ready', tier });
    });
  }

  for (const [stars, capacity, ratio, expected] of [
    [1, 101, 0.07, 8], [1, 101, 0.14, 15], [3, 100, 0.07, 21],
    [1, 1.0000000000000002, 1, 2], [1, 0.9999999999999999, 1, 1],
    [3, 0.33333333333333337, 1, 2], // Binary-rounded capacity is 1, decimal product is >1.
    [1, 1e21, 1e-21, 1], [1, 1e-7, 1e7, 1], [1, 5e-324, 5e-324, 1],
    [1, Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER],
  ]) {
    it(`ceil(${stars} * ${capacity} * ${ratio}) is ${expected}`, () => {
      expect(ceilPopulationThreshold(stars, capacity, ratio, 1)).toBe(expected);
    });
  }

  it('tier threshold uses original factors, not rounded derived capacity', () => {
    const populationTuning = { softCapacityPerHabitabilityStar: 0.33333333333333337,
      zeroHabitabilitySealedCapacity: authoredPopulationTuning.zeroHabitabilitySealedCapacity,
      regionSize: { relationship: 'square-root' as const, minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
      tierThresholds: { established: 0.25, developed: 0.5, highly_developed: 1 } };
    expect(getOrdinarySettlementTier({ ...tierFixture, population: 1, habitabilityStars: 3,
      populationTuning })).toMatchObject({ status: 'ready', softCapacity: 1, tier: 'developed' });
    expect(getOrdinarySettlementTier({ ...tierFixture, population: 2, habitabilityStars: 3,
      populationTuning })).toMatchObject({ status: 'ready', tier: 'highly_developed' });
  });

  it('rejects invalid factors and unsafe ceilings before conversion', () => {
    for (const invalid of [0, -1, NaN, Infinity, -Infinity]) {
      expect(ceilPopulationThreshold(invalid, 1, 1, 1)).toBeNull();
      expect(ceilPopulationThreshold(1, invalid, 1, 1)).toBeNull();
      expect(ceilPopulationThreshold(1, 1, invalid, 1)).toBeNull();
      expect(ceilPopulationThreshold(1, 1, 1, invalid)).toBeNull();
    }
    expect(ceilPopulationThreshold(1, Number.MAX_SAFE_INTEGER, 1.0000000000000002, 1)).toBeNull();
    expect(ceilPopulationThreshold(5, Number.MAX_SAFE_INTEGER, 1, 1)).toBeNull();
    expect(ceilPopulationThreshold(1, Number.MAX_VALUE, 1, 1)).toBeNull();
  });

  it('includes size exactly once in the shortest-decimal product', () => {
    expect(ceilPopulationThreshold(1, 100, 0.14, 0.5)).toBe(7);
    expect(ceilPopulationThreshold(1, 100, 0.07, 1.5)).toBe(11);
    expect(ceilPopulationThreshold(1, 100, 0.07, 0.9999999999999999)).toBe(7);
    expect(ceilPopulationThreshold(1, 100, 0.07, 1.0000000000000002)).toBe(8);
    expect(ceilPopulationThreshold(1, 1e200, 1e-200, 1e-200)).toBe(1);
    expect(ceilPopulationThreshold(1, 1e-200, 1e-200, 1e200)).toBe(1);
    expect(ceilPopulationThreshold(1, Number.MAX_SAFE_INTEGER, 1, 2)).toBeNull();
  });

  it('preserves size precision even when the floating capacity rounds to an integer', () => {
    const populationTuning = { ...decimalTuning, softCapacityPerHabitabilityStar: 0.33333333333333337,
      tierThresholds: { established: 0.25, developed: 0.5, highly_developed: 1 } };
    const input = { ...tierFixture, habitabilityStars: 1, populationTuning,
      regionSize: populationRegionSize(3) };
    expect(getOrdinarySettlementTier({ ...input, population: 1 }))
      .toMatchObject({ status: 'ready', softCapacity: 1, tier: 'developed' });
    expect(getOrdinarySettlementTier({ ...input, population: 2 }))
      .toMatchObject({ status: 'ready', tier: 'highly_developed' });
  });
});