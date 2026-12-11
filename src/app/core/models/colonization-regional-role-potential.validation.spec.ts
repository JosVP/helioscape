import { describe, expect, it } from 'vitest';
import { isRegionalRolePotentialQuery, isRegionalRolePotentialResult } from './colonization-regional-role-potential.validation';
import { economyTuning, hostileData } from '../systems/colonization/colonization-production-consumption-test-fixtures';

const query = { softCapacity: 1.25, focus: 'mining', matchingStars: 3, outputModifier: 1, economyTuning };
const ready = { status: 'ready', focus: 'mining', fullRoleProductionPerYear: 0.125 };

describe('strict regional role potential guards', () => {
  it('accepts fractional capacity and missing/null dependencies', () => {
    expect(isRegionalRolePotentialQuery(query)).toBe(true);
    expect(isRegionalRolePotentialQuery(Object.assign(Object.create(null), query))).toBe(true);
    expect(isRegionalRolePotentialQuery({ softCapacity: 1, focus: 'city', matchingStars: 0 })).toBe(true);
    expect(isRegionalRolePotentialQuery({ ...query, outputModifier: null, economyTuning: null })).toBe(true);
  });

  it.each([null, [], new Date(), Object.create(query), { ...query, assignedPopulation: 1 },
    { ...query, regionSize: 1 }, hostileData(query, 'softCapacity'), hostileData(query, 'focus', false)])
  ('rejects unknown shapes and descriptors before reading them', value => {
    expect(isRegionalRolePotentialQuery(value)).toBe(false);
  });

  it('rejects malformed capacity, matching stars, modifier and tuning', () => {
    for (const softCapacity of [0, -1, Infinity, NaN, undefined, Number.MAX_SAFE_INTEGER + 1]) {
      expect(isRegionalRolePotentialQuery({ ...query, softCapacity })).toBe(false);
    }
    for (const matchingStars of [-1, 0.5, 6, Infinity, undefined]) {
      expect(isRegionalRolePotentialQuery({ ...query, matchingStars })).toBe(false);
    }
    for (const key of ['economyTuning', 'outputModifier']) {
      for (const value of [undefined, {}, -1, Infinity]) {
        expect(isRegionalRolePotentialQuery({ ...query, matchingStars: 0, [key]: value })).toBe(false);
      }
    }
  });

  it('validates finite dimensioned ready reads, not inferred resident rates', () => {
    expect(isRegionalRolePotentialResult(ready)).toBe(true);
    expect(isRegionalRolePotentialResult({ ...ready, fullRoleProductionPerYear: 0 })).toBe(true);
    for (const value of [{ ...ready, focus: 'unknown' }, { ...ready, fullRoleProductionPerYear: Infinity },
      { ...ready, fullRoleProductionPerYear: -1 }, { ...ready, softCapacity: 1 }, hostileData(ready, 'focus')]) {
      expect(isRegionalRolePotentialResult(value)).toBe(false);
    }
    expect(isRegionalRolePotentialResult({ status: 'approval_required', reason: 'region_size' })).toBe(true);
    expect(isRegionalRolePotentialResult({ status: 'rejected', reason: 'arithmetic_precision' })).toBe(true);
    expect(isRegionalRolePotentialResult({ status: 'approval_required', reason: 'zero_fertility' })).toBe(false);
  });
});