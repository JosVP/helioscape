import type { GeographicRing } from '../../models/colonization-geometry.model';

export interface AreaIntegral {
  readonly value: number;
  readonly errorEstimate: number;
}

/** Neumaier summation retains low terms even when the next term is larger. */
export function sumAreaIntegrals(terms: readonly AreaIntegral[]): AreaIntegral {
  let sum = 0, correction = 0, magnitude = 0, error = 0;
  for (const term of terms) {
    const next = sum + term.value;
    correction += Math.abs(sum) >= Math.abs(term.value)
      ? (sum - next) + term.value : (term.value - next) + sum;
    sum = next;
    magnitude += Math.abs(term.value);
    error += term.errorEstimate;
  }
  return { value: sum + correction,
    errorEstimate: error + 8 * Number.EPSILON * magnitude };
}

/** sinc(x)-1, without subtracting nearly equal numbers at small angles.
 * Through x^10, omitted term <= |x|^12/13! for |x| <= 0.1.
 */
function sincMinusOne(x: number): number {
  if (Math.abs(x) > 0.1) return Math.sin(x) / x - 1;
  const square = x * x;
  return square * (-1 / 6 + square * (1 / 120 + square * (-1 / 5040
    + square * (1 / 362880 - square / 39916800))));
}

/** Integral of sin(latitude) d(longitude) along mapped straight segments.
 * CCW rings have negative integral; caller takes absolute exterior/hole values.
 * Subtract sin(referenceLatitude) from the integrand: its closed-ring integral
 * is zero. Evaluate the sine difference by a trig identity, not subtraction.
 * This avoids a latitude/longitude-offset cancellation floor for tiny regions.
 * Error estimate conservatively budgets IEEE operations and ordinary libm trig
 * rounding (64 eps); it is not a formal cross-engine interval-arithmetic bound.
 */
export function integrateSphericalRing(ring: GeographicRing): AreaIntegral {
  const radians = Math.PI / 180;
  const reference = ring[0][1];
  const terms: AreaIntegral[] = [];
  for (let i = 1; i < ring.length; i += 1) {
    const [longitude0, latitude0] = ring[i - 1];
    const [longitude1, latitude1] = ring[i];
    const longitudeDelta = (longitude1 - longitude0) * radians;
    const latitudeHalfDelta = (latitude1 - latitude0) * radians / 2;
    const midpoint = latitude0 / 2 + latitude1 / 2;
    const offset = ((latitude0 - reference) / 2 + (latitude1 - reference) / 2) * radians;
    const meanLatitude = (midpoint / 2 + reference / 2) * radians;
    const difference = 2 * Math.cos(meanLatitude) * Math.sin(offset / 2);
    const adjustment = Math.sin(midpoint * radians) * sincMinusOne(latitudeHalfDelta);
    const value = longitudeDelta * (difference + adjustment);
    const magnitude = Math.abs(longitudeDelta)
      * (Math.abs(difference) + Math.abs(adjustment) + Math.abs(offset)
        + latitudeHalfDelta * latitudeHalfDelta);
    terms.push({ value, errorEstimate: 64 * Number.EPSILON * magnitude });
  }
  return sumAreaIntegrals(terms);
}