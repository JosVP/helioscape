import { describe, expect, it } from 'vitest';
import type { GeographicGeometry, GeographicRing } from '../../models/colonization-geometry.model';
import { CONCAVE_SAMPLE_RING } from '../../models/colonization-geography-test-fixtures';
import { polygonGeometry, rectangleGeometry, rectangleRing, reverseGeometry,
  sphericalBandArea } from '../../models/colonization-region-size.spec-fixtures';
import { getSphericalRegionArea } from './colonization-spherical-area';

function area(geometry: unknown): number {
  const result = getSphericalRegionArea(geometry);
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') throw new Error(result.reason);
  return result.steradians;
}

function expectRelative(actual: number, expected: number, tolerance = 1e-12): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(expected * tolerance);
}

describe('getSphericalRegionArea', () => {
  it.each([
    { west: -20, south: -10, east: 40, north: 30 },
    { west: 100, south: 60, east: 130, north: 80 },
    { west: -180, south: 80, east: 0, north: 90 },
    { west: 0, south: -90, east: 180, north: -80 },
  ])('integrates analytical bands including explicit pole edges: %j', bounds => {
    const { west, south, east, north } = bounds;
    expectRelative(area(rectangleGeometry(west, south, east, north)),
      sphericalBandArea(west, south, east, north));
  });

  it('distinguishes equal flat rectangles at different latitudes', () => {
    const equatorial = area(rectangleGeometry(0, -5, 10, 5));
    const high = area(rectangleGeometry(0, 55, 10, 65));
    expectRelative(high / equatorial, Math.cos(Math.PI / 3));
  });

  it('integrates oblique mapped edges rather than great-circle chords', () => {
    const triangle: GeographicRing = [[0, 0], [60, 0], [60, 60], [0, 0]];
    // Sloped edge latitude rises linearly with longitude; exact antiderivative.
    const expected = 1 - Math.cos(Math.PI / 3);
    expectRelative(area(polygonGeometry(triangle)), expected);
    const subdivided: GeographicRing = [[0, 0], [30, 0], [60, 0], [60, 60], [30, 30], [0, 0]];
    expectRelative(area(polygonGeometry(subdivided)), expected);
  });

  it('handles concavity by subtracting the analytical notch', () => {
    expectRelative(area(polygonGeometry(CONCAVE_SAMPLE_RING)),
      sphericalBandArea(0, 0, 6, 6) - sphericalBandArea(2, 2, 4, 6));
  });

  it('subtracts holes independently of every winding', () => {
    const exterior = rectangleRing(10, 20, 40, 50);
    const hole = rectangleRing(15, 25, 25, 35);
    const expected = sphericalBandArea(10, 20, 40, 50) - sphericalBandArea(15, 25, 25, 35);
    for (const geometry of [polygonGeometry(exterior, hole), polygonGeometry(exterior, [...hole].reverse()),
      reverseGeometry(polygonGeometry(exterior, hole))]) expectRelative(area(geometry), expected);
  });

  it('sums disjoint pieces independently of order and winding', () => {
    const pieces = [[rectangleRing(-20, -10, -10, 0)], [rectangleRing(20, 40, 30, 50)]];
    const geometry: GeographicGeometry = { type: 'MultiPolygon', coordinates: pieces };
    const reordered: GeographicGeometry = { type: 'MultiPolygon', coordinates: [...pieces].reverse() };
    const expected = sphericalBandArea(-20, -10, -10, 0) + sphericalBandArea(20, 40, 30, 50);
    expectRelative(area(geometry), expected);
    expectRelative(area(reordered), expected);
    expectRelative(area(reverseGeometry(reordered)), expected);
  });

  it('preserves authored dateline splits without implicit wrapping', () => {
    const split: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
      [rectangleRing(170, -10, 180, 10)], [rectangleRing(-180, -10, -170, 10)],
    ] };
    expectRelative(area(split), area(rectangleGeometry(-10, -10, 10, 10)));
    expect(getSphericalRegionArea(rectangleGeometry(170, -10, -170, 10)))
      .toEqual({ status: 'rejected', reason: 'invalid-geometry' });
  });

  it.each([0, 60, 89.999])('retains tiny valid regions at latitude %s without gameplay epsilon', latitude => {
    const size = 1e-6;
    expectRelative(area(rectangleGeometry(120, latitude, 120 + size, latitude + size)),
      sphericalBandArea(120, latitude, 120 + size, latitude + size), 1e-9);
  });

  it('covers the unit sphere with four explicitly split mapped pieces', () => {
    const geometry: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
      [rectangleRing(-180, -90, 0, 0)], [rectangleRing(0, -90, 180, 0)],
      [rectangleRing(-180, 0, 0, 90)], [rectangleRing(0, 0, 180, 90)],
    ] };
    expectRelative(area(geometry), 4 * Math.PI);
  });

  it.each([
    { value: null }, { value: {} }, { value: { type: 'Point', coordinates: [0, 0] } },
    { value: polygonGeometry([[0, 0], [10, 0], [10, 10], [0, 10]]) },
    { value: polygonGeometry([[0, 0], [10, 10], [0, 10], [10, 0], [0, 0]]) },
    { value: rectangleGeometry(0, 0, 10, 91) },
    { value: rectangleGeometry(0, 0, Number.NaN, 10) },
    { value: polygonGeometry(rectangleRing(0, 0, 10, 10), rectangleRing(9, 9, 11, 11)) },
    { value: { type: 'MultiPolygon', coordinates: [[rectangleRing(0, 0, 10, 10)],
      [rectangleRing(5, 5, 15, 15)]] } },
  ])('rejects malformed/topologically invalid inputs without repair: %j', ({ value }) => {
    expect(getSphericalRegionArea(value)).toEqual({ status: 'rejected', reason: 'invalid-geometry' });
  });

  it('preserves existing near-touching hole rejection rather than repairing topology', () => {
    const inset = 1e-12;
    const geometry = polygonGeometry(rectangleRing(0, 0, 10, 10),
      rectangleRing(inset, inset, 10 - inset, 10 - inset));
    expect(getSphericalRegionArea(geometry)).toEqual({ status: 'rejected', reason: 'invalid-geometry' });
  });
});