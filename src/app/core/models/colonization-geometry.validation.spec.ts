import { describe, expect, it } from 'vitest';
import { CONCAVE_SAMPLE_RING, rectangleGeometry, rectangleRing } from './colonization-geography-test-fixtures';
import type { GeographicGeometry, GeographicRing } from './colonization-geometry.model';
import { geometryPieces, strictlyInsidePiece } from './colonization-geometry-sweep';
import { validateGeographicGeometry } from './colonization-geometry.validation';

describe('planar polygon holes and islands', () => {
  const exterior = rectangleRing(0, 0, 10, 10);
  const validHole = rectangleRing(2, 2, 4, 4);

  it('accepts holes, concavity and winding-independent pieces', () => {
    expect(() => validateGeographicGeometry({ type: 'Polygon', coordinates: [exterior, validHole] })).not.toThrow();
    expect(() => validateGeographicGeometry({ type: 'Polygon',
      coordinates: [CONCAVE_SAMPLE_RING, rectangleRing(0.5, 3, 1.5, 4)] })).not.toThrow();
    expect(() => validateGeographicGeometry({ type: 'Polygon',
      coordinates: [[...exterior].reverse(), [...validHole].reverse()] })).not.toThrow();
  });

  it.each([
    rectangleRing(-1, 2, 2, 4), rectangleRing(0, 2, 2, 4), rectangleRing(12, 2, 14, 4),
    [[0, 0], [2, 1], [1, 2], [0, 0]],
  ].map(hole => ({ hole })))('rejects holes crossing, touching or outside exterior $hole', ({ hole }) => {
    expect(() => validateGeographicGeometry({ type: 'Polygon', coordinates: [exterior, hole] })).toThrow('Hole');
  });

  it('rejects a hole whose vertices are inside a concave exterior but edges exit it', () => {
    const hole: GeographicRing = [[1, 5], [5, 5], [3, 1], [1, 5]];
    expect(() => validateGeographicGeometry({ type: 'Polygon',
      coordinates: [CONCAVE_SAMPLE_RING, hole] })).toThrow('Hole');
  });

  it.each([rectangleRing(3, 3, 5, 5), rectangleRing(4, 2, 6, 4),
    rectangleRing(2.5, 2.5, 3.5, 3.5), validHole].map(hole => ({ hole })))(
    'rejects overlapping, touching, nested or coincident holes $hole', ({ hole }) => {
    expect(() => validateGeographicGeometry({ type: 'Polygon',
      coordinates: [exterior, validHole, hole] })).toThrow('Holes');
  });

  it('accepts disjoint islands, point contacts and island inside another piece hole', () => {
    for (const coordinates of [
      [[rectangleRing(0, 0, 2, 2)], [rectangleRing(3, 0, 5, 2)]],
      [[rectangleRing(0, 0, 2, 2)], [rectangleRing(2, 2, 4, 4)]],
      [[exterior, validHole], [rectangleRing(2.5, 2.5, 3.5, 3.5)]],
    ]) expect(() => validateGeographicGeometry({ type: 'MultiPolygon', coordinates })).not.toThrow();
  });

  it('rejects overlapping, contained and exactly coincident pieces', () => {
    for (const other of [rectangleRing(1, 1, 3, 3), rectangleRing(0.5, 0.5, 1, 1),
      rectangleRing(0, 0, 2, 2), [...rectangleRing(0, 0, 2, 2)].reverse()]) {
      expect(() => validateGeographicGeometry({ type: 'MultiPolygon',
        coordinates: [[rectangleRing(0, 0, 2, 2)], [other]] })).toThrow('overlap');
    }
  });

  it('detects concave overlap where neither exterior start vertex is inside the other', () => {
    expect(() => validateGeographicGeometry({ type: 'MultiPolygon',
      coordinates: [[CONCAVE_SAMPLE_RING], [rectangleRing(-1, 4, 7, 5)]] })).toThrow('overlap');
    expect(() => validateGeographicGeometry({ type: 'MultiPolygon',
      coordinates: [[CONCAVE_SAMPLE_RING], [rectangleRing(2.5, 3, 3.5, 5)]] })).not.toThrow();
  });

  it('detects sloping-edge crossings without a contained exterior start vertex', () => {
    expect(() => validateGeographicGeometry({ type: 'MultiPolygon', coordinates: [
      [[[0, 0], [6, 0], [3, 6], [0, 0]]], [[[0, 4], [6, 4], [3, -2], [0, 4]]],
    ] })).toThrow('overlap');
  });

  it('accepts split dateline pieces without stitching opposite edges', () => {
    const geometry: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
      [rectangleRing(170, 0, 180, 10)], [rectangleRing(-180, 0, -170, 10)],
    ] };
    expect(() => validateGeographicGeometry(geometry)).not.toThrow();
    expect(geometryPieces(geometry).some(piece => strictlyInsidePiece([-175, 5], piece))).toBe(true);
  });

  it('keeps anchors out of holes/boundaries and concave notches', () => {
    const piece = [exterior, validHole];
    for (const point of [[0, 5], [2, 3], [3, 3], [11, 5]] as const) {
      expect(strictlyInsidePiece(point, piece)).toBe(false);
    }
    expect(strictlyInsidePiece([1, 5], piece)).toBe(true);
    expect(strictlyInsidePiece([3, 4], [CONCAVE_SAMPLE_RING])).toBe(false);
  });

  it.each([null, [], {}, { type: 'Polygon', coordinates: [] },
    { type: 'MultiPolygon', coordinates: [] }, { type: 'GeometryCollection', coordinates: [] },
    { ...rectangleGeometry(0, 0, 2, 2), geodesic: true }])('rejects unsupported shape %j', value => {
    expect(() => validateGeographicGeometry(value)).toThrow();
  });
});