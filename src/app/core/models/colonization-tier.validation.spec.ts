import { describe, expect, it } from 'vitest';
import { isCloudSettlementTierQuery, isOrdinaryTierQuery, isSettlementTierQuery } from './colonization-tier.validation';
import { getOrdinarySettlementTier } from '../systems/colonization/colonization-tier';
import { ordinaryFixture, populationRegionSize, tierFixture, withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

describe('tier preparation unknown-input guards', () => {
  it('validates cloud population against its authored hard capacity', () => {
    const populationConfig = { establishedThreshold: 142_500, developedThreshold: 381_250,
      highlyDevelopedThreshold: 723_750, hardCapacity: 973_750 };
    expect(isCloudSettlementTierQuery({ population: 723_750, populationConfig })).toBe(true);
    for (const patch of [{ population: 973_751 }, { population: 0.5 }, { populationConfig: null },
      { extra: true }]) {
      expect(isCloudSettlementTierQuery({ population: 723_750, populationConfig, ...patch })).toBe(false);
    }
  });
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
    const { populationTuning: unusedPopulation, economyTuning: unusedEconomy, ...withoutConfiguration } = tierFixture;
    expect(unusedPopulation).toBeDefined();
    expect(unusedEconomy).toBeDefined();
    expect(isOrdinaryTierQuery(withoutConfiguration)).toBe(true);
    expect(isOrdinaryTierQuery({ ...tierFixture, populationTuning: null, economyTuning: null })).toBe(true);
    expect(getOrdinarySettlementTier(withoutConfiguration))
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

  it('rejects missing and foreign size identity before any approval gates', () => {
    for (const patch of [{ regionSize: undefined }, { regionSize: 1 }, { planetId: 'earth' },
      { regionId: 'foreign' }, { regionSize: populationRegionSize(1, 'venus') },
      { regionSize: { ...populationRegionSize(), purpose: 'real-map-unavailable' } }]) {
      expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: 0,
        populationTuning: null, economyTuning: null, ...patch }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    for (const accessor of [true, false]) {
      for (const key of ['planetId', 'regionId', 'regionSize']) {
        expect(isOrdinaryTierQuery(withHostileProperty(tierFixture, key, accessor))).toBe(false);
      }
    }
  });

  it('validates unavailable identity before gating numerical preparation', () => {
    const regionSize = { purpose: 'real-map-unavailable', read: { status: 'unavailable', mapId: 'real',
      planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal', reason: 'absent-authority' } };
    expect(getOrdinarySettlementTier({ ...tierFixture, regionSize }))
      .toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(getOrdinarySettlementTier({ ...tierFixture, regionSize, regionId: 'foreign', habitabilityStars: 0,
      populationTuning: null, economyTuning: null })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    const adapter = { settlement: ordinaryFixture, habitabilityStars: 0, populationTuning: null, economyTuning: null,
      regionSize: { ...regionSize, read: { ...regionSize.read, regionId: ordinaryFixture.regionId } } };
    expect(isSettlementTierQuery(adapter)).toBe(true);
    expect(isSettlementTierQuery({ ...adapter, regionSize })).toBe(false);
  });
});