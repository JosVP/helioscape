import { describe, expect, it } from 'vitest';
import { isColonyPopulationTuning } from '../../models/colonization-economy.validation';
import { isNaturalGrowthQuery } from '../../models/colonization-natural-growth.validation';
import { isOrdinaryTierQuery } from '../../models/colonization-tier.validation';
import { getOrdinarySettlementTier, getOrdinarySoftCapacity } from './colonization-tier';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { growthFixture, naturalGrowthFixture, tierFixture } from './colonization-population-test-fixtures';

const fractionalTuning = { softCapacityPerHabitabilityStar: 0.5,
  tierThresholds: { established: 0.15, developed: 0.4, highly_developed: 0.75 } };

describe('fractional derived ordinary soft capacity', () => {
  for (const [stars, capacity] of [[1, 0.5], [2, 1], [3, 1.5], [4, 2], [5, 2.5]]) {
    it(`uses supplied fractional tuning consistently for ${stars} stars`, () => {
      const tierQuery = { ...tierFixture, population: 2, habitabilityStars: stars,
        populationTuning: fractionalTuning };
      const growthQuery = { ...growthFixture, population: 2, habitabilityStars: stars,
        populationTuning: fractionalTuning };
      expect(isColonyPopulationTuning(fractionalTuning)).toBe(true);
      expect(isOrdinaryTierQuery(tierQuery)).toBe(true);
      expect(isNaturalGrowthQuery(growthQuery)).toBe(true);
      expect(getOrdinarySoftCapacity(stars, fractionalTuning)).toBe(capacity);
      expect(getOrdinarySettlementTier(tierQuery)).toMatchObject({ status: 'ready',
        tier: 'highly_developed', softCapacity: capacity });
      const rate = naturalGrowthFixture.baseAnnualGrowthRate
        * (naturalGrowthFixture.baseGrowthEase + stars * naturalGrowthFixture.habitabilityEasePerStar)
        / (1 + Math.pow(2 / capacity, naturalGrowthFixture.diminishingExponent));
      expect(getNaturalGrowthIncrement(growthQuery)).toEqual({ status: 'proposed',
        increment: Math.floor(2 * rate), annualGrowthRate: rate, softCapacity: capacity });
    });
  }

  it('positive fractional tuning is not a population-count or approval restriction', () => {
    expect(getOrdinarySettlementTier({ population: 1, habitabilityStars: 1,
      populationTuning: fractionalTuning })).toEqual({ status: 'approval_required', reason: 'economy_tuning' });
    expect(getNaturalGrowthIncrement({ kind: 'ordinary', population: 1, habitabilityStars: 1,
      primaryFocus: 'city', populationTuning: fractionalTuning }))
      .toEqual({ status: 'approval_required', reason: 'natural_growth_tuning' });
    expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: 0,
      populationTuning: fractionalTuning })).toEqual({ status: 'approval_required', reason: 'zero_habitability' });
  });

  for (const invalid of [0, -0.5, NaN, Infinity, -Infinity]) {
    it(`invalid capacity ${invalid} rejects even with zero stars or missing configs`, () => {
      const populationTuning = { ...fractionalTuning, softCapacityPerHabitabilityStar: invalid };
      expect(isColonyPopulationTuning(populationTuning)).toBe(false);
      for (const stars of [0, 1]) {
        expect(getOrdinarySoftCapacity(stars, populationTuning)).toBeNull();
        for (const economyTuning of [tierFixture.economyTuning, null]) {
          expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: stars,
            populationTuning, economyTuning })).toEqual({ status: 'rejected', reason: 'invalid_input' });
        }
        for (const growthTuning of [naturalGrowthFixture, null]) {
          expect(getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars: stars,
            populationTuning, growthTuning, roleModifier: null }))
            .toEqual({ status: 'rejected', reason: 'invalid_input' });
        }
        expect(getOrdinarySettlementTier({ population: 1, habitabilityStars: stars, populationTuning }))
          .toEqual({ status: 'rejected', reason: 'invalid_input' });
        expect(getNaturalGrowthIncrement({ kind: 'ordinary', population: 1, primaryFocus: 'city',
          habitabilityStars: stars, populationTuning })).toEqual({ status: 'rejected', reason: 'invalid_input' });
      }
    });
  }

  it('retains safe-integer restrictions for actual residents', () => {
    for (const population of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity]) {
      expect(getOrdinarySettlementTier({ ...tierFixture, population, populationTuning: fractionalTuning }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(getNaturalGrowthIncrement({ ...growthFixture, population, populationTuning: fractionalTuning }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('still rejects true multiplied-capacity overflow in both kernels', () => {
    for (const perStar of [Number.MAX_SAFE_INTEGER, Number.MAX_VALUE]) {
      const populationTuning = { ...fractionalTuning, softCapacityPerHabitabilityStar: perStar };
      expect(isColonyPopulationTuning(populationTuning)).toBe(true);
      expect(getOrdinarySoftCapacity(3, populationTuning)).toBeNull();
      expect(getOrdinarySettlementTier({ ...tierFixture, populationTuning }))
        .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
      expect(getNaturalGrowthIncrement({ ...growthFixture, populationTuning }))
        .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    }
  });
});