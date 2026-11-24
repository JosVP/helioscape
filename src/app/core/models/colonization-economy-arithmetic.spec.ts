import { describe, expect, it } from 'vitest';
import { addEconomyAmounts, divideEconomyAmounts, multiplyEconomyAmounts, subtractEconomyAmounts,
  withEconomyArithmetic } from './colonization-economy-arithmetic';

describe('finite-range economy arithmetic', () => {
  it.each([[1, Number.MIN_VALUE, 0.4, 1e308], [1e308, 1e308, 1e-308],
    [Number.MIN_VALUE, 0.6, 1e308]])('recovers representable extreme product %j', (...factors) => {
    const expected = factors.length === 4 ? (Number.MIN_VALUE * 1e308) * 0.4
      : factors[0] === Number.MIN_VALUE ? (Number.MIN_VALUE * 1e308) * 0.6 : 1e308;
    const result = multiplyEconomyAmounts(...factors);
    expect(result).toBeGreaterThan(0);
    expect(Math.abs(result / expected - 1)).toBeLessThanOrEqual(2 * Number.EPSILON);
  });

  it.each([[1_500_000, 1.2, 0.7, 1], [17, 0.3, 1.6, 0.25],
    [Number.MIN_VALUE, 1], [Number.MIN_VALUE, 2]])('preserves ordinary ordered multiplication %j', (...factors) => {
    expect(multiplyEconomyAmounts(...factors)).toBe(factors.reduce((total, factor) => total * factor, 1));
  });

  it('intentional zero wins over extreme intermediates', () => {
    expect(multiplyEconomyAmounts(Number.MAX_VALUE, Number.MAX_VALUE, 0)).toBe(0);
    expect(multiplyEconomyAmounts(Number.MIN_VALUE, 0.4, 0)).toBe(0);
  });

  it.each([[Number.MIN_VALUE, 0.5], [Number.MIN_VALUE, Number.MIN_VALUE]])
  ('rejects genuinely positive-to-zero products %j', (...factors) => {
    expect(withEconomyArithmetic(() => multiplyEconomyAmounts(...factors)))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
  });

  it('nonfinite final product is overflow, not precision', () => {
    expect(withEconomyArithmetic(() => multiplyEconomyAmounts(Number.MAX_VALUE, 2)))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it.each([[1, 1e-20], [1e-20, 1]])('rejects complete addition absorption %s + %s', (left, right) => {
    expect(withEconomyArithmetic(() => addEconomyAmounts(left, right)))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(withEconomyArithmetic(() => subtractEconomyAmounts(left, right)))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
  });

  it('ordinary ulp rounding is allowed and exact cancellation remains zero', () => {
    expect(addEconomyAmounts(0.1, 0.2)).toBe(0.1 + 0.2);
    expect(subtractEconomyAmounts(1, 1e-12)).toBe(1 - 1e-12);
    expect(subtractEconomyAmounts(Number.MIN_VALUE, Number.MIN_VALUE)).toBe(0);
    expect(subtractEconomyAmounts(Number.MAX_VALUE, Number.MAX_VALUE)).toBe(0);
  });

  it('positive coverage cannot silently divide to zero', () => {
    expect(withEconomyArithmetic(() => divideEconomyAmounts(Number.MIN_VALUE, Number.MAX_VALUE)))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(divideEconomyAmounts(0, Number.MAX_VALUE)).toBe(0);
  });

  it('does not swallow programming errors', () => {
    expect(() => withEconomyArithmetic(() => { throw new TypeError('bug'); })).toThrow('bug');
  });
});