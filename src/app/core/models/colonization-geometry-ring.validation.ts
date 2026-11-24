import { isContractArray } from './colonization-contract-validation';
import type { GeographicPosition, GeographicRing } from './colonization-geometry.model';
import { GEOGRAPHY_EPSILON, cross, ringSegments, samePosition, segmentsTouch,
  sharedSegmentLength } from './colonization-geometry-math';

export function isGeographicPosition(value: unknown): value is GeographicPosition {
  return isContractArray(value) && value.length === 2
    && typeof value[0] === 'number' && Number.isFinite(value[0])
    && typeof value[1] === 'number' && Number.isFinite(value[1])
    && value[0] >= -180 && value[0] <= 180 && value[1] >= -90 && value[1] <= 90;
}

export function validateGeographicRing(value: unknown): asserts value is GeographicRing {
  if (!isContractArray(value) || value.length < 4 || !value.every(isGeographicPosition)) {
    throw new Error('Ring requires finite longitude/latitude tuples');
  }
  if (!samePosition(value[0], value[value.length - 1])) throw new Error('Ring is not closed');
  const edges = ringSegments(value);
  let twiceArea = 0;
  for (const edge of edges) {
    const dx = edge.end[0] - edge.start[0], dy = edge.end[1] - edge.start[1];
    if (Math.abs(dx) > 180) throw new Error('Dateline segment must split, not wrap');
    if (Math.hypot(dx, dy) <= GEOGRAPHY_EPSILON) throw new Error('Degenerate ring edge');
    // Translate to first vertex to avoid cancellation at large longitude offsets.
    twiceArea += cross(value[0], edge.start, edge.end);
  }
  for (let i = 0; i < edges.length; i += 1) {
    for (let j = i + 1; j < edges.length; j += 1) {
      const adjacent = j === i + 1 || (i === 0 && j === edges.length - 1);
      if (adjacent ? sharedSegmentLength(edges[i], edges[j]) > GEOGRAPHY_EPSILON
        : segmentsTouch(edges[i], edges[j])) throw new Error('Ring self-intersects or self-touches');
    }
  }
  if (Math.abs(twiceArea) <= GEOGRAPHY_EPSILON ** 2) throw new Error('Degenerate ring area');
}