import type { RegionGeographyProperties } from './colonization-geography.model';
import type { RegionBoundary } from './colonization-geometry.model';
import { GEOGRAPHY_EPSILON, ringSegments, sharedSegmentLength } from './colonization-geometry-math';
import { geometryPieces } from './colonization-geometry-sweep';

function shareBorder(a: RegionBoundary, b: RegionBoundary): boolean {
  const left = geometryPieces(a.geometry).flatMap(piece => piece.flatMap(ring => ringSegments(ring)));
  const right = geometryPieces(b.geometry).flatMap(piece => piece.flatMap(ring => ringSegments(ring)));
  return left.some(edge => right.some(other => sharedSegmentLength(edge, other) > GEOGRAPHY_EPSILON));
}

/** Checks authored graph against borders; never creates/fixes gameplay edges.
 * Partial collinear segments count. Corner contact does not. Dateline/pole seam
 * adjacency is NOT inferred: split maps must supply actual shared planar edges.
 */
export function validateGeographyTopology(map: {
  readonly regions: readonly Pick<RegionGeographyProperties, 'id' | 'neighborRegionIds'>[];
  readonly boundaries: readonly RegionBoundary[];
}): void {
  const boundaries = new Map(map.boundaries.map(boundary => [boundary.regionId, boundary]));
  for (let i = 0; i < map.regions.length; i += 1) {
    for (let j = i + 1; j < map.regions.length; j += 1) {
      const a = map.regions[i], b = map.regions[j];
      const left = boundaries.get(a.id), right = boundaries.get(b.id);
      if (!left || !right) throw new Error('Missing region boundary');
      const shared = shareBorder(left, right);
      const authored = a.neighborRegionIds.includes(b.id);
      if (authored && !shared) throw new Error(`Authored neighbors lack shared edge: ${a.id},${b.id}`);
      if (!authored && shared) throw new Error(`Missing authored adjacency: ${a.id},${b.id}`);
    }
  }
}