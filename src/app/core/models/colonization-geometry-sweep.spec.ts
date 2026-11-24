import { describe, expect, it } from 'vitest';
import type { GeographicPolygonCoordinates, GeographicRing } from './colonization-geometry.model';
import { visitGeographyCells } from './colonization-geometry-sweep';
import { rectangleRing } from './colonization-geography-test-fixtures';

function reverse(piece: GeographicPolygonCoordinates): GeographicPolygonCoordinates {
  return piece.map(ring => [...ring].reverse());
}

function assertPartition(pieces: readonly GeographicPolygonCoordinates[]): void {
  let visited = 0;
  visitGeographyCells(pieces, occupied => {
    visited += 1;
    expect(occupied.slice(1).filter(Boolean).length).toBe(occupied[0] ? 1 : 0);
  });
  expect(visited).toBeGreaterThan(0);
}

describe('canonical geometry sweep cells', () => {
  it.each([false, true])('accepts identical decimal triangle/domain, reversed=%s', reversed => {
    const triangle: GeographicPolygonCoordinates = [[[-0.3, 1.5], [0.7, 1.5], [-0.3, 3.3], [-0.3, 1.5]]];
    assertPartition([triangle, reversed ? reverse(triangle) : triangle]);
  });

  it.each([
    [0.2, 1, -0.8, 0], [-0.2, 0.2, -1.2, -0.8], [-0.2, 0.2, -1.2, -0.7999999999999999],
  ])('accepts opposing exact diagonals in bounds [%s,%s,%s,%s]', (west, east, south, north) => {
    const domain = [rectangleRing(west, south, east, north)];
    const a: GeographicPolygonCoordinates = [[[west, south], [east, south], [west, north], [west, south]]];
    const b: GeographicPolygonCoordinates = [[[east, south], [east, north], [west, north], [east, south]]];
    for (const pieces of [[domain, a, b], [reverse(domain), reverse(b), reverse(a)]]) assertPartition(pieces);
  });

  it.each([false, true])('accepts subdivided shared decimal diagonals, reversed=%s', reversed => {
    const a: GeographicPolygonCoordinates = [[[0.25, -0.75], [1, -0.75], [0.25, 0], [0.25, -0.75]]];
    const b: GeographicPolygonCoordinates = [[[1, -0.75], [1, 0], [0.25, 0],
      [0.5, -0.25], [0.75, -0.5], [1, -0.75]]];
    const pieces = [[rectangleRing(0.25, -0.75, 1, 0)], a, b];
    assertPartition(reversed ? pieces.map(reverse) : pieces);
  });

  it.each([5e-10, -5e-10])('retains real diagonal gap/overlap offset %s', offset => {
    const a: GeographicPolygonCoordinates = [[[0.2, -0.8], [1, -0.8], [0.2, 0], [0.2, -0.8]]];
    const b: GeographicPolygonCoordinates = [[[1, -0.8 + offset], [1, 0],
      [0.2, offset], [1, -0.8 + offset]]];
    let defect = false;
    visitGeographyCells([[rectangleRing(0.2, -0.8, 1, 0)], a, b], occupied => {
      if (occupied[0] && occupied.slice(1).filter(Boolean).length === (offset > 0 ? 0 : 2)) defect = true;
    });
    expect(defect).toBe(true);
  });

  it('does not merge adjacent representable longitude events', () => {
    const ring: GeographicRing = [[0.2, 0], [0.2 + Number.EPSILON / 8, 0],
      [0.2 + Number.EPSILON / 8, 1], [0.2, 1], [0.2, 0]];
    expect(() => visitGeographyCells([[ring]], () => undefined))
      .toThrow('Unresolvable geometry longitude interval');
  });

  it('does not merge adjacent representable latitude events', () => {
    const ring = rectangleRing(0, 0.2, 1, 0.2 + Number.EPSILON / 8);
    expect(() => visitGeographyCells([[ring]], () => undefined))
      .toThrow('Unresolvable geometry latitude interval');
  });
});