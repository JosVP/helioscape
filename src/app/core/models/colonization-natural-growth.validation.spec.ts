import { describe, expect, it } from 'vitest';
import { isCloudNaturalGrowthQuery, isColonyNaturalGrowthTuning, isNaturalGrowthQuery }
  from './colonization-natural-growth.validation';
import { getCloudNaturalGrowthIncrement, getNaturalGrowthIncrement }
  from '../systems/colonization/colonization-natural-growth';
import { growthFixture, naturalGrowthFixture, populationRegionSize,
  withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

describe('Plan10-C natural growth unknown-input contracts', () => {
  it('strictly validates cloud capacity and incoming resident reservations', () => {
    const cloud = { kind: 'cloud', population: 500_000, incomingResidents: 20_000,
      hardCapacity: 973_750, growthTuning: naturalGrowthFixture };
    expect(isCloudNaturalGrowthQuery(cloud)).toBe(true);
    for (const patch of [
      { population: Number.MAX_SAFE_INTEGER + 1 },
      { incomingResidents: -1 },
      { incomingResidents: 473_751 },
      { hardCapacity: 0 },
      { growthTuning: { ...naturalGrowthFixture, extra: 1 } },
      { extra: 1 },
    ]) {
      expect(isCloudNaturalGrowthQuery({ ...cloud, ...patch })).toBe(false);
    }
    expect(getCloudNaturalGrowthIncrement({ ...cloud, growthTuning: null }))
      .toEqual({ status: 'approval_required', reason: 'natural_growth_tuning' });
  });

  it('requires exactly three growth tuning fields, with no focus/exponent configuration', () => {
    expect(isColonyNaturalGrowthTuning(naturalGrowthFixture)).toBe(true);
    expect(Object.keys(naturalGrowthFixture).sort()).toEqual([
      'baseAnnualGrowthRate', 'baseGrowthEase', 'habitabilityEasePerStar',
    ]);
    for (const key of ['baseAnnualGrowthRate', 'baseGrowthEase', 'habitabilityEasePerStar']) {
      const partial: Record<string, unknown> = { ...naturalGrowthFixture };
      delete partial[key];
      expect(isColonyNaturalGrowthTuning(partial)).toBe(false);
    }
    for (const patch of [{ diminishingExponent: 0.5 },
      { growthByFocus: { agriculture: 1, mining: 1, city: 1 } }]) {
      expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, ...patch })).toBe(false);
      expect(isNaturalGrowthQuery({ ...growthFixture, growthTuning: { ...naturalGrowthFixture, ...patch } })).toBe(false);
    }
  });
  for (const key of ['baseAnnualGrowthRate', 'baseGrowthEase']) {
    for (const value of [-1, 0, NaN, Infinity, -Infinity, '1', null, undefined]) {
      it(`rejects ${key}=${String(value)}`, () => {
        expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, [key]: value })).toBe(false);
      });
    }
  }
  it('allows zero per-star ease and finite extremes for kernel precision checks', () => {
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, habitabilityEasePerStar: 0 })).toBe(true);
    for (const value of [-1, NaN, Infinity, -Infinity, '1', null, undefined]) {
      expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, habitabilityEasePerStar: value })).toBe(false);
    }
    for (const key of ['baseAnnualGrowthRate', 'baseGrowthEase', 'habitabilityEasePerStar']) {
      for (const value of [Number.MIN_VALUE, Number.MAX_VALUE]) {
        expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, [key]: value })).toBe(true);
      }
    }
  });
  it('requires whole safe resident counts, valid stars and every ordinary focus', () => {
    for (const population of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, population })).toBe(false);
    }
    for (const population of [0, 1, Number.MAX_SAFE_INTEGER]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, population })).toBe(true);
    }
    for (const habitabilityStars of [-1, 0.1, 6, NaN, Infinity, '3', null]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, habitabilityStars })).toBe(false);
    }
    for (const primaryFocus of ['agriculture', 'mining', 'city']) {
      expect(isNaturalGrowthQuery({ ...growthFixture, primaryFocus })).toBe(true);
    }
    expect(isNaturalGrowthQuery({ ...growthFixture, primaryFocus: 'surface' })).toBe(false);
    for (const kind of ['cloud', 'terminator', 'outpost']) {
      expect(isNaturalGrowthQuery({ ...growthFixture, kind })).toBe(false);
    }
  });
  it('allows only missing/null tuning dependencies, never optional identity or size escapes', () => {
    const { populationTuning, growthTuning, ...required } = growthFixture;
    expect(populationTuning).toBeDefined();
    expect(growthTuning).toBeDefined();
    expect(isNaturalGrowthQuery(required)).toBe(true);
    expect(isNaturalGrowthQuery({ ...growthFixture, populationTuning: null,
      growthTuning: null })).toBe(true);
    for (const key of ['kind', 'population', 'habitabilityStars', 'primaryFocus', 'planetId', 'regionId', 'regionSize']) {
      const partial: Record<string, unknown> = { ...growthFixture };
      delete partial[key];
      expect(isNaturalGrowthQuery(partial)).toBe(false);
    }
    for (const value of [undefined, {}, [], false, { baseAnnualGrowthRate: 0.005 }]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, growthTuning: value })).toBe(false);
      expect(isNaturalGrowthQuery({ ...growthFixture, populationTuning: value })).toBe(false);
    }
    for (const roleModifier of [undefined, null, 0, 1, 1.25]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, roleModifier })).toBe(false);
    }
  });
  it('validates malformed dependencies before tuning, unavailable-size or zero-star gates', () => {
    const regionSize = { purpose: 'real-map-unavailable', read: { status: 'unavailable', mapId: 'real',
      planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal', reason: 'absent-authority' } };
    expect(isNaturalGrowthQuery({ ...growthFixture, regionSize })).toBe(true);
    for (const patch of [{ growthTuning: {} }, { populationTuning: {} }, { population: 0.5 },
      { primaryFocus: 'surface' }, { planetId: 'earth' }, { regionId: 'foreign' }, { roleModifier: null }]) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, regionSize, habitabilityStars: 0,
        populationTuning: null, growthTuning: null, ...patch }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    for (const patch of [{ regionSize: undefined }, { regionSize: null }, { regionSize: 1 },
      { regionSize: {} }, { regionId: '' }, { planetId: 'earth' }, { regionId: 'foreign' },
      { regionSize: populationRegionSize(1, 'venus') }, { regionSize: populationRegionSize(1, 'mars', 'foreign') },
      { regionSize: { ...populationRegionSize(), purpose: 'real-map-unavailable' } }]) {
      expect(getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars: 0,
        populationTuning: null, growthTuning: null, ...patch }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(isNaturalGrowthQuery({ ...growthFixture, planetId: 'venus', regionSize: populationRegionSize(1, 'venus') }))
      .toBe(true);
  });
  it('rejects hidden/accessor/symbol/extra/inherited properties at every new contract layer', () => {
    for (const accessor of [false, true]) {
      for (const key of ['population', 'planetId', 'regionId', 'regionSize', 'growthTuning']) {
        expect(isNaturalGrowthQuery(withHostileProperty(growthFixture, key, accessor))).toBe(false);
      }
      for (const key of ['baseAnnualGrowthRate', 'baseGrowthEase', 'habitabilityEasePerStar']) {
        expect(isColonyNaturalGrowthTuning(withHostileProperty(naturalGrowthFixture, key, accessor))).toBe(false);
      }
      const regionSize = populationRegionSize();
      expect(isNaturalGrowthQuery({ ...growthFixture,
        regionSize: withHostileProperty(regionSize, 'read', accessor) })).toBe(false);
      expect(isNaturalGrowthQuery({ ...growthFixture, regionSize: { ...regionSize,
        read: withHostileProperty(regionSize.read, 'multiplier', accessor) } })).toBe(false);
      expect(isNaturalGrowthQuery({ ...growthFixture,
        growthTuning: withHostileProperty(naturalGrowthFixture, 'baseGrowthEase', accessor) })).toBe(false);
    }
    expect(isNaturalGrowthQuery({ ...growthFixture, extra: 1 })).toBe(false);
    expect(isNaturalGrowthQuery({ ...growthFixture, [Symbol('extra')]: 1 })).toBe(false);
    expect(isNaturalGrowthQuery(Object.create(growthFixture))).toBe(false);
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, extra: 1 })).toBe(false);
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, [Symbol('extra')]: 1 })).toBe(false);
    expect(isColonyNaturalGrowthTuning(Object.create(naturalGrowthFixture))).toBe(false);
  });
});