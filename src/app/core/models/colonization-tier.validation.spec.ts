import { describe, expect, it } from 'vitest';
import { isOrdinaryTierQuery, isSettlementTierQuery } from './colonization-tier.validation';
import { getOrdinarySettlementTier } from '../systems/colonization/colonization-tier';
import { ordinaryFixture, tierFixture, withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

describe('tier preparation unknown-input guards', () => {
  for (const population of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null]) {
    it(`rejects population ${String(population)}`, () => {
      expect(isOrdinaryTierQuery({ ...tierFixture, population })).toBe(false);
    });
  }
  for (const habitabilityStars of [-1, 0.5, 5.1, 6, NaN, Infinity, '3', null]) {
    it(`rejects stars ${String(habitabilityStars)}`, () => {
      expect(isOrdinaryTierQuery({ ...tierFixture, habitabilityStars })).toBe(false);
    });
  }
  it('accepts absent/null configuration but rejects malformed supplied configuration', () => {
    expect(isOrdinaryTierQuery({ population: 0, habitabilityStars: 1 })).toBe(true);
    expect(isOrdinaryTierQuery({ ...tierFixture, populationTuning: null, economyTuning: null })).toBe(true);
    expect(getOrdinarySettlementTier({ population: 0, habitabilityStars: 1 }))
      .toEqual({ status: 'approval_required', reason: 'population_tuning' });
    expect(getOrdinarySettlementTier({ ...tierFixture, economyTuning: null }))
      .toEqual({ status: 'approval_required', reason: 'economy_tuning' });
    for (const value of [undefined, {}, [], false, { extra: 1 }]) {
      expect(isOrdinaryTierQuery({ ...tierFixture, populationTuning: value })).toBe(false);
      expect(isOrdinaryTierQuery({ ...tierFixture, economyTuning: value })).toBe(false);
    }
  });
  it('rejects invalid capacity/thresholds/output rates even behind zero-star gate', () => {
    for (const capacity of [-1, 0, NaN, Infinity]) {
      expect(isOrdinaryTierQuery({ ...tierFixture, populationTuning: {
        ...tierFixture.populationTuning, softCapacityPerHabitabilityStar: capacity } })).toBe(false);
    }
    for (const established of [-1, 0, 0.4, 2, NaN, Infinity]) {
      expect(isOrdinaryTierQuery({ ...tierFixture, habitabilityStars: 0, populationTuning: {
        ...tierFixture.populationTuning, tierThresholds: { established, developed: 0.4, highly_developed: 0.75 },
      } })).toBe(false);
    }
    expect(isOrdinaryTierQuery({ ...tierFixture, economyTuning: {
      ...tierFixture.economyTuning, tierModifiers: { pioneer: NaN, established: 1, developed: 1, highly_developed: 1 },
    } })).toBe(false);
  });
  it('rejects extra/symbol/hidden/accessor/inherited fields without reading getters', () => {
    expect(isOrdinaryTierQuery({ ...tierFixture, extra: 1 })).toBe(false);
    expect(isOrdinaryTierQuery({ ...tierFixture, [Symbol('extra')]: 1 })).toBe(false);
    for (const accessor of [true, false]) {
      expect(isOrdinaryTierQuery(withHostileProperty(tierFixture, 'population', accessor))).toBe(false);
      expect(isOrdinaryTierQuery({ ...tierFixture,
        populationTuning: withHostileProperty(tierFixture.populationTuning ?? {}, 'tierThresholds', accessor),
      })).toBe(false);
      expect(isSettlementTierQuery({ habitabilityStars: 3,
        settlement: withHostileProperty(ordinaryFixture, 'population', accessor) })).toBe(false);
    }
    expect(isOrdinaryTierQuery(Object.create(tierFixture))).toBe(false);
  });
});