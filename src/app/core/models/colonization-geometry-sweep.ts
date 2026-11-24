import type { GeographicGeometry, GeographicPolygonCoordinates,
  GeographicPosition } from './colonization-geometry.model';
import type { GeographicSegment } from './colonization-geometry-math';
import { cross, intersectionLongitude, locateInRing,
  ringSegments } from './colonization-geometry-math';

export function geometryPieces(geometry: GeographicGeometry): readonly GeographicPolygonCoordinates[] {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

export function strictlyInsidePiece(point: GeographicPosition,
  piece: GeographicPolygonCoordinates): boolean {
  return locateInRing(point, piece[0]) === 1
    && piece.slice(1).every(hole => locateInRing(point, hole) === -1);
}

/** Same exact line uses one authored endpoint pair, including subdivisions.
 * No epsilon grouping: nearby parallel edges must still expose real slivers.
 */
function canonicalLines(edges: readonly GeographicSegment[]): ReadonlyMap<GeographicSegment, GeographicSegment> {
  const sorted = edges.map(edge => edge.start[0] <= edge.end[0]
    ? edge : { start: edge.end, end: edge.start }).sort((a, b) =>
    a.start[0] - b.start[0] || a.start[1] - b.start[1]
    || b.end[0] - a.end[0] || b.end[1] - a.end[1]);
  const lines: GeographicSegment[] = [];
  for (const edge of sorted) {
    if (edge.start[0] === edge.end[0]) continue;
    const index = lines.findIndex(line => cross(line.start, line.end, edge.start) === 0
      && cross(line.start, line.end, edge.end) === 0);
    if (index === -1) lines.push(edge);
    else if (edge.end[0] > lines[index].end[0]) lines[index] = { start: lines[index].start, end: edge.end };
  }
  return new Map(edges.map(edge => [edge, lines.find(line =>
    cross(line.start, line.end, edge.start) === 0 && cross(line.start, line.end, edge.end) === 0) ?? edge]));
}

function latitudeAt(edge: GeographicSegment, x: number): number {
  const [ax, ay] = edge.start, [bx, by] = edge.end;
  return ay + (x - ax) * (by - ay) / (bx - ax);
}

/** Vertical ray uses the very same ordinates as the sweep, without boundary tolerance. */
function insideCellRing(point: GeographicPosition, ring: readonly GeographicSegment[],
  latitudes: ReadonlyMap<GeographicSegment, number>): boolean {
  let inside = false;
  for (const edge of ring) {
    const latitude = latitudes.get(edge);
    if (latitude !== undefined && latitude > point[1]) inside = !inside;
  }
  return inside;
}

/** Visits arrangement cells, not a raster/grid or area-sum heuristic.
 * Every vertex and edge intersection splits x into slabs. Edge order is fixed
 * within each slab; sampling each open y interval detects every positive-area
 * overlap/gap, including concave and coincident polygons and holes.
 * Unrepresentable probe intervals reject rather than silently skipping gaps.
 * Double precision, not an exact-arithmetic GIS proof for arbitrary scales.
 */
export function visitGeographyCells(pieces: readonly GeographicPolygonCoordinates[],
  visit: (occupied: readonly boolean[], point: GeographicPosition) => void): void {
  const rings = pieces.map(piece => piece.map(ring => ringSegments(ring)));
  const edges = rings.flatMap(piece => piece.flatMap(ring => ring));
  const lines = canonicalLines(edges);
  const events = edges.flatMap(edge => [edge.start[0], edge.end[0]]);
  for (let i = 0; i < edges.length; i += 1) {
    for (let j = i + 1; j < edges.length; j += 1) {
      const longitude = intersectionLongitude(edges[i], edges[j]);
      if (longitude !== null) events.push(longitude);
    }
  }
  const longitudes = [...new Set(events)].sort((a, b) => a - b);
  for (let i = 1; i < longitudes.length; i += 1) {
    const left = longitudes[i - 1], right = longitudes[i];
    const x = left + (right - left) / 2;
    if (x <= left || x >= right) throw new Error('Unresolvable geometry longitude interval');
    const latitudes = new Map<GeographicSegment, number>();
    for (const edge of edges) {
      const ax = edge.start[0], bx = edge.end[0];
      if (x > Math.min(ax, bx) && x < Math.max(ax, bx)) {
        latitudes.set(edge, latitudeAt(lines.get(edge) ?? edge, x));
      }
    }
    const ordinates = [...new Set(latitudes.values())].sort((a, b) => a - b);
    for (let j = 1; j < ordinates.length; j += 1) {
      const lower = ordinates[j - 1], upper = ordinates[j];
      const point: GeographicPosition = [x, lower + (upper - lower) / 2];
      if (point[1] <= lower || point[1] >= upper) throw new Error('Unresolvable geometry latitude interval');
      visit(rings.map(piece => insideCellRing(point, piece[0], latitudes)
        && piece.slice(1).every(hole => !insideCellRing(point, hole, latitudes))), point);
    }
  }
}

export function rejectPieceOverlaps(pieces: readonly GeographicPolygonCoordinates[]): void {
  if (pieces.length < 2) return;
  visitGeographyCells(pieces, occupied => {
    if (occupied.filter(Boolean).length > 1) throw new Error('Geometry pieces overlap');
  });
}