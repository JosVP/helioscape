import type { GeographicPosition, GeographicRing } from './colonization-geometry.model';

/** Absolute planar tolerance in degrees. Sub-tolerance features unsupported.
 * Double precision authoring validation, not robust GIS/spherical arithmetic.
 */
export const GEOGRAPHY_EPSILON = 1e-9;

export interface GeographicSegment {
  readonly start: GeographicPosition;
  readonly end: GeographicPosition;
}

export function ringSegments(ring: GeographicRing): readonly GeographicSegment[] {
  return ring.slice(1).map((end, index) => ({ start: ring[index], end }));
}

export function samePosition(a: GeographicPosition, b: GeographicPosition): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

export function cross(a: GeographicPosition, b: GeographicPosition,
  c: GeographicPosition): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

export function onSegment(point: GeographicPosition, edge: GeographicSegment): boolean {
  const length = Math.hypot(edge.end[0] - edge.start[0], edge.end[1] - edge.start[1]);
  return Math.abs(cross(edge.start, edge.end, point)) <= GEOGRAPHY_EPSILON * length
    && point[0] >= Math.min(edge.start[0], edge.end[0]) - GEOGRAPHY_EPSILON
    && point[0] <= Math.max(edge.start[0], edge.end[0]) + GEOGRAPHY_EPSILON
    && point[1] >= Math.min(edge.start[1], edge.end[1]) - GEOGRAPHY_EPSILON
    && point[1] <= Math.max(edge.start[1], edge.end[1]) + GEOGRAPHY_EPSILON;
}

export function segmentsTouch(a: GeographicSegment, b: GeographicSegment): boolean {
  if (onSegment(a.start, b) || onSegment(a.end, b)
    || onSegment(b.start, a) || onSegment(b.end, a)) return true;
  return cross(a.start, a.end, b.start) * cross(a.start, a.end, b.end) < 0
    && cross(b.start, b.end, a.start) * cross(b.start, b.end, a.end) < 0;
}

export function sharedSegmentLength(a: GeographicSegment, b: GeographicSegment): number {
  const dx = a.end[0] - a.start[0], dy = a.end[1] - a.start[1];
  const length = Math.hypot(dx, dy);
  if (length <= GEOGRAPHY_EPSILON
    || Math.abs(cross(a.start, a.end, b.start)) > GEOGRAPHY_EPSILON * length
    || Math.abs(cross(a.start, a.end, b.end)) > GEOGRAPHY_EPSILON * length) return 0;
  const project = (p: GeographicPosition): number =>
    ((p[0] - a.start[0]) * dx + (p[1] - a.start[1]) * dy) / length;
  const left = project(b.start), right = project(b.end);
  return Math.max(0, Math.min(length, Math.max(left, right)) - Math.max(0, Math.min(left, right)));
}

/** Intersection x for shared vertices or intersecting nonparallel finite segments. */
export function intersectionLongitude(a: GeographicSegment,
  b: GeographicSegment): number | null {
  // Shared authored vertices are already sweep events; recomputation can add a phantom ULP slab.
  for (const point of [a.start, a.end]) {
    if (samePosition(point, b.start) || samePosition(point, b.end)) return point[0];
  }
  const ax = a.end[0] - a.start[0], ay = a.end[1] - a.start[1];
  const bx = b.end[0] - b.start[0], by = b.end[1] - b.start[1];
  const denominator = ax * by - ay * bx;
  if (denominator === 0) return null;
  const dx = b.start[0] - a.start[0], dy = b.start[1] - a.start[1];
  const t = (dx * by - dy * bx) / denominator;
  const u = (dx * ay - dy * ax) / denominator;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  if (t === 0) return a.start[0];
  if (t === 1) return a.end[0];
  if (u === 0) return b.start[0];
  if (u === 1) return b.end[0];
  return a.start[0] + t * ax;
}

/** Boundary=0, strict interior=1, exterior=-1. Winding independent. */
export function locateInRing(point: GeographicPosition, ring: GeographicRing): -1 | 0 | 1 {
  let inside = false;
  for (const edge of ringSegments(ring)) {
    if (onSegment(point, edge)) return 0;
    const [ax, ay] = edge.start, [bx, by] = edge.end;
    if ((ay > point[1]) !== (by > point[1])
      && point[0] < ax + (point[1] - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside ? 1 : -1;
}