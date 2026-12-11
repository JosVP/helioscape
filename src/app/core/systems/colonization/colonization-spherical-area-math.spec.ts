import { describe, expect, it } from 'vitest';
import { rectangleRing, sphericalBandArea } from '../../models/colonization-region-size.spec-fixtures';
import { integrateSphericalRing, sumAreaIntegrals } from './colonization-spherical-area-math';

describe('spherical integral arithmetic', () => {
  it('retains small positive pieces between cancelling large terms', () => {
    const result = sumAreaIntegrals([
      { value: 1, errorEstimate: 0 }, { value: 1e-20, errorEstimate: 0 },
      { value: -1, errorEstimate: 0 },
    ]);
    expect(result.value).toBe(1e-20);
    // A positive answer alone is not evidence of resolved area precision.
    expect(result.errorEstimate).toBeGreaterThan(result.value);
  });

  it('propagates uncertainty through hole subtraction and piece summation', () => {
    expect(sumAreaIntegrals([{ value: 2, errorEstimate: 1e-10 },
      { value: -1, errorEstimate: 2e-10 }]).errorEstimate).toBeGreaterThanOrEqual(3e-10);
  });

  it.each([1e-6, 1, 10, 60])('bounds analytical rectangle error across small/general angles: %s', size => {
    const result = integrateSphericalRing(rectangleRing(10, 20, 10 + size, 20 + size));
    const expected = sphericalBandArea(10, 20, 10 + size, 20 + size);
    expect(result.value).toBeLessThan(0);
    expect(Math.abs(Math.abs(result.value) - expected)).toBeLessThanOrEqual(result.errorEstimate);
  });

  it('reverses integral sign with winding, including tiny polar geometry', () => {
    const ring = rectangleRing(120, 89.999, 120.000001, 89.999001);
    const forward = integrateSphericalRing(ring);
    const backward = integrateSphericalRing([...ring].reverse());
    expect(Math.abs(forward.value + backward.value))
      .toBeLessThanOrEqual(forward.errorEstimate + backward.errorEstimate);
    expect(forward.errorEstimate).toBeLessThan(Math.abs(forward.value));
  });
});