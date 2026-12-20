import { describe, expect, it } from 'vitest';
import type { OrdinaryPopulationCapacityQuery } from '../../models/colonization-population-capacity.model';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';
import { getOrdinarySettlementTier, getOrdinarySoftCapacity } from './colonization-tier';
import { authoredPopulationTuning, populationRegionSize, tierFixture } from './colonization-population-test-fixtures';

const query: OrdinaryPopulationCapacityQuery = { planetId: tierFixture.planetId, regionId: tierFixture.regionId,
  habitabilityStars: 3, regionSize: populationRegionSize(), populationTuning: authoredPopulationTuning };
const fractionalTuning = { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: 0.5 };

describe('shared ordinary population capacity', () => {
  for (const stars of [1, 2, 3, 4, 5]) {
    for (const multiplier of [0.7, 1, 1.5]) {
      it(`scales ${stars} Habitability stars by ${multiplier} exactly once`, () => {
        const input = { ...query, habitabilityStars: stars, regionSize: populationRegionSize(multiplier) };
        const capacity = authoredPopulationTuning.softCapacityPerHabitabilityStar * multiplier * stars;
        expect(resolveOrdinaryPopulationCapacity(input)).toEqual({ status: 'ready', softCapacity: capacity,
          factors: { kind: 'area_scaled', habitabilityStars: stars, perStarCapacity: 750_000, sizeMultiplier: multiplier } });
        expect(getOrdinarySoftCapacity(input)).toBe(capacity);
        expect(getOrdinarySettlementTier({ ...tierFixture, ...input })).toMatchObject({ softCapacity: capacity,
          capacityFactors: { kind: 'area_scaled', habitabilityStars: stars, perStarCapacity: 750_000,
            sizeMultiplier: multiplier } });
      });
    }
  }

  it('keeps positive fractional capacities rather than rounding or clamping', () => {
    for (const stars of [1, 2, 3, 4, 5]) {
      const input = { ...query, habitabilityStars: stars, populationTuning: fractionalTuning,
        regionSize: populationRegionSize(0.5) };
      expect(getOrdinarySoftCapacity(input)).toBe(0.25 * stars);
      expect(getOrdinarySettlementTier({ ...tierFixture, ...input, population: 2 }))
        .toMatchObject({ status: 'ready', tier: 'highly_developed', softCapacity: 0.25 * stars });
    }
  });

  it('uses no optional size default or focus/productivity multiplier', () => {
    const { regionSize: omitted, ...withoutSize } = query;
    expect(omitted).toBeDefined();
    for (const input of [withoutSize, { ...query, sizeMultiplier: 1 }, { ...query, primaryFocus: 'mining' },
      { ...query, fertilityStars: 5 }, { ...query, mineralsStars: 5 }]) {
      expect(resolveOrdinaryPopulationCapacity(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('gates explicit absent size authority without fabricating a capacity', () => {
    const regionSize = { purpose: 'real-map-unavailable', read: { status: 'unavailable',
      mapId: 'real', planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal', reason: 'absent-authority' } };
    expect(resolveOrdinaryPopulationCapacity({ ...query, regionSize }))
      .toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(getOrdinarySettlementTier({ ...tierFixture, regionSize }))
      .toEqual({ status: 'approval_required', reason: 'region_size' });
  });

  it('keeps sealed-pioneer capacity fixed at 250,000 regardless of region size', () => {
    for (const multiplier of [0.7, 1, 1.5]) {
      expect(resolveOrdinaryPopulationCapacity({ ...query, habitabilityStars: 0,
        regionSize: populationRegionSize(multiplier) }))
        .toEqual({ status: 'ready', softCapacity: 250_000,
          factors: { kind: 'sealed_pioneer', capacity: 250_000 } });
    }
    const unavailableSize = { purpose: 'real-map-unavailable', read: { status: 'unavailable',
      mapId: 'real', planetId: 'mars', regionId: 'region',
      groupId: 'mars-surface-coastal', reason: 'absent-authority' } } as const;
    expect(resolveOrdinaryPopulationCapacity({ ...query, habitabilityStars: 0, regionSize: unavailableSize }))
      .toEqual({ status: 'ready', softCapacity: 250_000,
        factors: { kind: 'sealed_pioneer', capacity: 250_000 } });
  });

  it('gates absent tuning and accepts the exact largest safe capacity', () => {
    expect(resolveOrdinaryPopulationCapacity({ ...query, populationTuning: null }))
      .toEqual({ status: 'approval_required', reason: 'population_tuning' });
    expect(getOrdinarySoftCapacity({ ...query, habitabilityStars: 1, populationTuning: {
      ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MAX_SAFE_INTEGER } }))
      .toBe(Number.MAX_SAFE_INTEGER);
  });

  it('rejects malformed supplied baseline even behind missing configuration and zero stars', () => {
    for (const baseline of [0, -0.5, NaN, Infinity, -Infinity]) {
      const populationTuning = { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: baseline };
      for (const habitabilityStars of [0, 1]) {
        const input = { ...query, habitabilityStars, populationTuning };
        expect(resolveOrdinaryPopulationCapacity(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
        expect(getOrdinarySoftCapacity(input)).toBeNull();
        expect(getOrdinarySettlementTier({ ...tierFixture, ...input, economyTuning: null }))
          .toEqual({ status: 'rejected', reason: 'invalid_input' });
      }
    }
  });

  it('keeps safe whole resident validation distinct from fractional capacity validation', () => {
    for (const population of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity]) {
      expect(getOrdinarySettlementTier({ ...tierFixture, population, populationTuning: fractionalTuning }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('rejects overflow and positive-product underflow explicitly', () => {
    for (const perStar of [Number.MAX_SAFE_INTEGER, Number.MAX_VALUE]) {
      const populationTuning = { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: perStar };
      expect(resolveOrdinaryPopulationCapacity({ ...query, populationTuning }))
        .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
      expect(getOrdinarySettlementTier({ ...tierFixture, populationTuning }))
        .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    }
    const populationTuning = { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MIN_VALUE };
    const input = { ...query, populationTuning, regionSize: populationRegionSize(0.1) };
    expect(resolveOrdinaryPopulationCapacity(input)).toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(getOrdinarySettlementTier({ ...tierFixture, ...input }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(getOrdinarySoftCapacity(input)).toBeNull();
  });

  it('does not reject a safe final product solely because stars times baseline is unsafe', () => {
    const input = { ...query, habitabilityStars: 5, regionSize: populationRegionSize(0.1), populationTuning: {
      ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MAX_SAFE_INTEGER } };
    expect(resolveOrdinaryPopulationCapacity(input).status).toBe('ready');
  });

  it('does not mutate or freeze caller facts', () => {
    const input = structuredClone(query);
    const before = structuredClone(input);
    resolveOrdinaryPopulationCapacity(input);
    expect(input).toEqual(before);
    expect(Object.isFrozen(input.regionSize.read)).toBe(false);
  });

  it('recovers a positive final subnormal capacity from an underflowing intermediate', () => {
    const input = { ...query, habitabilityStars: 5, regionSize: populationRegionSize(0.25), populationTuning: {
      ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MIN_VALUE } };
    expect(Number.MIN_VALUE * 0.25).toBe(0);
    expect(resolveOrdinaryPopulationCapacity(input)).toMatchObject({ status: 'ready', softCapacity: Number.MIN_VALUE });
  });
});