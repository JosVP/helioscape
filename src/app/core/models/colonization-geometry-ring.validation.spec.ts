import { describe, expect, it } from 'vitest';
import { CONCAVE_SAMPLE_RING, rectangleRing } from './colonization-geography-test-fixtures';
import { isGeographicPosition, validateGeographicRing } from './colonization-geometry-ring.validation';

describe('planar geographic positions and rings', () => {
  it('accepts longitude-first bounds and explicit pole edges', () => {
    expect(isGeographicPosition([180, 90])).toBe(true);
    expect(isGeographicPosition([-180, -90])).toBe(true);
    expect(() => validateGeographicRing(rectangleRing(-90, 80, 90, 90))).not.toThrow();
    expect(() => validateGeographicRing(rectangleRing(-90, -90, 90, -80))).not.toThrow();
  });

  it.each([[181, 0], [0, 91], [-181, 0], [0, -91], [Infinity, 1], [1, NaN],
    [0], [0, 0, 0], ['0', 1], null, undefined].map(value => ({ value })))(
    'rejects invalid tuple $value', ({ value }) => {
    expect(isGeographicPosition(value)).toBe(false);
  });

  it('accepts concavity, reversed winding and collinear subdivided edges', () => {
    for (const ring of [CONCAVE_SAMPLE_RING, [...CONCAVE_SAMPLE_RING].reverse(),
      [[0, 0], [1, 0], [2, 0], [2, 2], [0, 2], [0, 0]]]) {
      expect(() => validateGeographicRing(ring)).not.toThrow();
    }
  });

  it.each([
    [], [[0, 0], [1, 0], [0, 0]],
    [[0, 0], [2, 0], [2, 2], [0, 2]],
    [[0, 0], [1, 0], [1, 0], [0, 1], [0, 0]],
    [[0, 0], [1, 0], [2, 0], [0, 0]],
    [[0, 0], [4, 4], [0, 4], [4, 0], [0, 0]],
    [[0, 0], [4, 0], [4, 4], [2, 0], [0, 4], [0, 0]],
    [[0, 0], [4, 0], [2, 0], [2, 4], [0, 4], [0, 0]],
    [[0, 0], [3, 0], [3, 3], [0, 3], [0, 0], [1, 1], [0, 0]],
  ].map(ring => ({ ring })))('rejects open, degenerate, crossing, touching and backtracking rings $ring', ({ ring }) => {
    expect(() => validateGeographicRing(ring)).toThrow();
  });

  it('requires split dateline pieces even on a pole', () => {
    expect(() => validateGeographicRing(rectangleRing(-170, 0, 170, 10))).toThrow('split');
    expect(() => validateGeographicRing(rectangleRing(-180, 80, 180, 90))).toThrow('split');
    expect(() => validateGeographicRing(rectangleRing(170, 0, 180, 10))).not.toThrow();
    expect(() => validateGeographicRing(rectangleRing(-180, 0, -170, 10))).not.toThrow();
  });

  it('rejects sparse arrays, accessors and hidden coordinate properties', () => {
    const sparse = new Array(2);
    const getter = [0, 0];
    Object.defineProperty(getter, '0', { enumerable: true, get: () => { throw new Error('not read'); } });
    const hidden = [0, 0];
    Object.defineProperty(hidden, 'extra', { value: 1 });
    for (const value of [sparse, getter, hidden]) expect(isGeographicPosition(value)).toBe(false);
  });
});