import { describe, expect, it } from 'vitest';
import { isResourceIntervalFailure, isResourceIntervalResult } from './colonization-reserves-result.validation';
import { isResourceIntervalQuery } from './colonization-reserves.validation';
import { intervalQuery } from '../systems/colonization/colonization-economy-test-fixtures';
import { hostileData } from '../systems/colonization/colonization-production-consumption-test-fixtures';
import { settleResourceInterval } from '../systems/colonization/colonization-reserves';

describe('strict interval boundaries', () => {
  it('accepts finite fractional plain/null-prototype facts, including zero elapsed', () => {
    expect(isResourceIntervalQuery({ ...intervalQuery, startingStock: 0.1, elapsedYears: 0 })).toBe(true);
    expect(isResourceIntervalQuery(Object.assign(Object.create(null), intervalQuery))).toBe(true);
  });

  it.each(Object.keys(intervalQuery))('requires own enumerable %s data and rejects invalid quantities', key => {
    const omitted: Record<string, unknown> = { ...intervalQuery };
    delete omitted[key];
    for (const value of [omitted, hostileData(intervalQuery, key), hostileData(intervalQuery, key, false),
      ...[-1, Infinity, NaN, undefined, null, '1'].map(number => ({ ...intervalQuery, [key]: number }))]) {
      expect(isResourceIntervalQuery(value)).toBe(false);
      expect(settleResourceInterval(value)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it.each([null, [], new Date(), Object.create(intervalQuery), { ...intervalQuery, extra: 0 },
    { ...intervalQuery, [Symbol('extra')]: 0 }, { ...intervalQuery, reserveCapacityConsumptionRatio: 0 }])
  ('rejects non-contract data %j', input => {
    expect(isResourceIntervalQuery(input)).toBe(false);
  });

  it('malformed data rejects even when stock is over capacity', () => {
    expect(settleResourceInterval({ ...intervalQuery, startingStock: 13, additionalCosts: undefined }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each([
    { annualConsumption: Number.MAX_VALUE, reserveCapacityConsumptionRatio: 2 },
    { annualProduction: Number.MAX_VALUE, elapsedYears: 2 },
    { annualConsumption: Number.MAX_VALUE, elapsedYears: 2, reserveCapacityConsumptionRatio: 0.5 },
    { annualProduction: 0, annualConsumption: 1e308, additionalCosts: 1e308, reserveCapacityConsumptionRatio: 1 },
  ])('rejects nonfinite derived capacity/interval/import arithmetic %j', changes => {
    expect(settleResourceInterval({ ...intervalQuery, ...changes }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('strict result guards allow signed net and excess stock but forbid negative/nonfinite quantities', () => {
    const result = settleResourceInterval({ ...intervalQuery, annualProduction: 0 });
    expect(isResourceIntervalResult(result)).toBe(true);
    expect(isResourceIntervalResult({ ...result, annualNet: -1, intervalNet: -0.125 })).toBe(true);
    expect(isResourceIntervalResult({ ...result, endingStock: 13 })).toBe(true);
    for (const malformed of [{ ...result, intervalNet: Infinity }, { ...result, endingStock: -1 },
      { ...result, uncoveredImports: NaN }, { ...result, extra: 0 },
      hostileData(result, 'annualNet')]) expect(isResourceIntervalResult(malformed)).toBe(false);
    expect(isResourceIntervalFailure({ status: 'approval_required', reason: 'reserve_capacity_shrink' })).toBe(false);
    expect(isResourceIntervalFailure({ status: 'approval_required', reason: 'retain_stock' })).toBe(false);
    expect(isResourceIntervalFailure({ status: 'rejected', reason: 'arithmetic_overflow', extra: 0 })).toBe(false);
  });
});