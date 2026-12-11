/** Inclusive resident threshold from the exact product of four positive finite factors.
 * Each factor uses Number.toString() shortest-decimal semantics, NOT its binary rational
 * expansion or an epsilon-adjusted product. Scientific notation becomes a BigInt mantissa
 * and base-ten exponent; multiply those rationals before ceiling or converting to Number.
 * Pass stars, per-star capacity, ratio and size separately: rounding capacity first loses facts.
 * Invalid factors or an unsafe integer ceiling reject with null; no clamp or unsafe cast.
 */
export function ceilPopulationThreshold(
  stars: number, perStarCapacity: number, ratio: number, sizeMultiplier: number,
): number | null {
  const factors = [stars, perStarCapacity, ratio, sizeMultiplier];
  if (!factors.every(factor => Number.isFinite(factor) && factor > 0)) return null;
  let numerator = 1n;
  let exponent = 0;
  for (const factor of factors) {
    const [mantissa, scientificExponent = '0'] = factor.toString().split('e');
    const decimalPlaces = mantissa.includes('.') ? mantissa.length - mantissa.indexOf('.') - 1 : 0;
    numerator *= BigInt(mantissa.replace('.', ''));
    exponent += Number(scientificExponent) - decimalPlaces;
  }
  const denominator = exponent < 0 ? 10n ** BigInt(-exponent) : 1n;
  if (exponent > 0) numerator *= 10n ** BigInt(exponent);
  const ceiling = (numerator + denominator - 1n) / denominator;
  if (ceiling <= 0n || ceiling > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(ceiling);
}