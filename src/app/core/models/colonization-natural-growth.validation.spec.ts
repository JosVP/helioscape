import { describe, expect, it } from 'vitest';
import { isColonyNaturalGrowthTuning, isNaturalGrowthQuery } from './colonization-natural-growth.validation';
import { getNaturalGrowthIncrement } from '../systems/colonization/colonization-natural-growth';
import { growthFixture, naturalGrowthFixture, withHostileProperty } from '../systems/colonization/colonization-population-test-fixtures';

describe('natural growth proposal unknown-input contracts', () => {
  it('requires the complete growth configuration and all three explicit focus multipliers', () => {
    expect(isColonyNaturalGrowthTuning(naturalGrowthFixture)).toBe(true);
    for (const key of Object.keys(naturalGrowthFixture)) {
      const partial: Record<string, unknown> = { ...naturalGrowthFixture };
      delete partial[key];
      expect(isColonyNaturalGrowthTuning(partial)).toBe(false);
    }
    for (const key of ['agriculture', 'mining', 'city']) {
      const roles: Record<string, unknown> = { ...naturalGrowthFixture.growthByFocus };
      delete roles[key];
      expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, growthByFocus: roles })).toBe(false);
    }
  });
  for (const key of ['baseAnnualGrowthRate', 'baseGrowthEase', 'diminishingExponent']) {
    for (const value of [-1, 0, NaN, Infinity, '1', null]) {
      it(`rejects ${key}=${String(value)}`, () => {
        expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, [key]: value })).toBe(false);
      });
    }
  }
  it('validates ease contribution and every positive growth-by-focus multiplier', () => {
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, habitabilityEasePerStar: 0 })).toBe(true);
    for (const value of [-1, NaN, Infinity, '1', null]) {
      expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, habitabilityEasePerStar: value })).toBe(false);
    }
    for (const role of ['agriculture', 'mining', 'city']) {
      for (const value of [-1, 0, NaN, Infinity, null]) {
        expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture,
          growthByFocus: { ...naturalGrowthFixture.growthByFocus, [role]: value } })).toBe(false);
      }
    }
  });
  it('rejects malformed counts/roles/configuration even if another approval is missing', () => {
    for (const population of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, population })).toBe(false);
    }
    for (const habitabilityStars of [-1, 0.1, 6, NaN, Infinity]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, habitabilityStars })).toBe(false);
    }
    expect(isNaturalGrowthQuery({ ...growthFixture, primaryFocus: 'surface' })).toBe(false);
    for (const value of [undefined, {}, [], false]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, growthTuning: value })).toBe(false);
      expect(isNaturalGrowthQuery({ ...growthFixture, populationTuning: value })).toBe(false);
      expect(isNaturalGrowthQuery({ ...growthFixture, roleModifier: value })).toBe(false);
    }
    for (const roleModifier of [-1, 0, NaN, Infinity]) {
      expect(isNaturalGrowthQuery({ ...growthFixture, roleModifier })).toBe(false);
    }
    expect(getNaturalGrowthIncrement({ ...growthFixture, growthTuning: {}, roleModifier: null }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
  it('accepts missing/null approval fields but never an incomplete supplied growth config', () => {
    expect(isNaturalGrowthQuery({ kind: 'ordinary', population: 0,
      habitabilityStars: 0, primaryFocus: 'city' })).toBe(true);
    expect(isNaturalGrowthQuery({ ...growthFixture, populationTuning: null,
      growthTuning: null, roleModifier: null })).toBe(true);
    expect(isNaturalGrowthQuery({ ...growthFixture, growthTuning: { baseAnnualGrowthRate: 0.01 } })).toBe(false);
  });
  it('rejects hidden/accessor/symbol/extra/inherited properties at every new contract layer', () => {
    for (const accessor of [false, true]) {
      expect(isNaturalGrowthQuery(withHostileProperty(growthFixture, 'population', accessor))).toBe(false);
      expect(isColonyNaturalGrowthTuning(withHostileProperty(naturalGrowthFixture, 'baseGrowthEase', accessor)))
        .toBe(false);
      expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture,
        growthByFocus: withHostileProperty(naturalGrowthFixture.growthByFocus, 'city', accessor) })).toBe(false);
    }
    expect(isNaturalGrowthQuery({ ...growthFixture, extra: 1 })).toBe(false);
    expect(isNaturalGrowthQuery({ ...growthFixture, [Symbol('extra')]: 1 })).toBe(false);
    expect(isNaturalGrowthQuery(Object.create(growthFixture))).toBe(false);
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture, extra: 1 })).toBe(false);
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture,
      growthByFocus: { ...naturalGrowthFixture.growthByFocus, extra: 1 } })).toBe(false);
    expect(isColonyNaturalGrowthTuning({ ...naturalGrowthFixture,
      growthByFocus: { ...naturalGrowthFixture.growthByFocus, [Symbol('extra')]: 1 } })).toBe(false);
  });
});