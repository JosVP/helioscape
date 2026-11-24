export type EconomyArithmeticReason = 'arithmetic_overflow' | 'arithmetic_precision';

export interface EconomyArithmeticFailure {
  readonly status: 'rejected';
  readonly reason: EconomyArithmeticReason;
}

class EconomyArithmeticError extends Error {
  constructor(readonly reason: EconomyArithmeticReason) {
    super(reason);
  }
}

/** Internal pure-kernel boundary; programming errors must not become economic rejections. */
export function withEconomyArithmetic<T>(calculate: () => T): T | EconomyArithmeticFailure {
  try {
    return calculate();
  } catch (error: unknown) {
    if (!(error instanceof EconomyArithmeticError)) throw error;
    return Object.freeze({ status: 'rejected', reason: error.reason });
  }
}

function finite(value: number): number {
  if (!Number.isFinite(value)) throw new EconomyArithmeticError('arithmetic_overflow');
  return value;
}

/** Finite IEEE arithmetic, not exact decimal accounting. Ordinary rounding is allowed;
 * complete absorption of either nonzero operand is not. Exact cancellation stays zero.
 * Callers validate finite inputs. No epsilon, rounding-up, ledger or balance mutation.
 */
export function addEconomyAmounts(left: number, right: number): number {
  const result = finite(left + right);
  if (left !== 0 && right !== 0 && (result === left || result === right)) {
    throw new EconomyArithmeticError('arithmetic_precision');
  }
  return result;
}

export function subtractEconomyAmounts(left: number, right: number): number {
  return addEconomyAmounts(left, -right);
}

/** Nonnegative finite factors. Keep original left-to-right results unless an intermediate
 * leaves the normal range. Binary scaling then retains extreme factors until final rounding.
 * Explicit zero factors mean zero. A positive final rounded to zero rejects precision;
 * a nonfinite final rejects overflow. Representable subnormals and ordinary ulp rounding stand.
 */
export function multiplyEconomyAmounts(...factors: readonly number[]): number {
  if (factors.some(factor => factor === 0)) return 0;
  let ordinary = 1;
  let rangeLoss = false;
  for (const factor of factors) {
    ordinary *= factor;
    if (!Number.isFinite(ordinary) || ordinary < 2 ** -1022) rangeLoss = true;
  }
  if (!rangeLoss) return ordinary;
  let mantissa = 1;
  let exponent = 0;
  for (const factor of factors) {
    // log2(MAX_VALUE) rounds to 1024; clamp so the divisor itself stays finite.
    const shift = Math.min(1023, Math.floor(Math.log2(factor)));
    mantissa *= factor / 2 ** shift;
    exponent += shift;
    while (mantissa >= 2) {
      mantissa /= 2;
      exponent++;
    }
  }
  const result = exponent < -1022
    ? (mantissa * 2 ** (exponent + 1074)) * Number.MIN_VALUE
    : (mantissa * 2 ** Math.min(exponent, 1023)) * 2 ** Math.max(0, exponent - 1023);
  finite(result);
  if (result === 0) throw new EconomyArithmeticError('arithmetic_precision');
  return result;
}

export function divideEconomyAmounts(production: number, need: number): number {
  const result = finite(production / need);
  if (production > 0 && result === 0) throw new EconomyArithmeticError('arithmetic_precision');
  return result;
}