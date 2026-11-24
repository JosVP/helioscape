import type { SampleGeographyMap } from './colonization-geography.model';
import type { GeographicCoverageDomain, GeographicGeometry,
  GeographicPolygonCoordinates } from './colonization-geometry.model';
import { geometryPieces, visitGeographyCells } from './colonization-geometry-sweep';

export function coverageGeometry(domain: GeographicCoverageDomain): GeographicGeometry {
  if (domain.type === 'geometry') return domain.geometry;
  const { west, east, south, north } = domain.bounds;
  return { type: 'Polygon', coordinates: [
    [[west, south], [east, south], [east, north], [west, north], [west, south]],
  ] };
}

/** Explicit partial-domain partition; no planet-sized bounding box/count guess.
 * Closed boundaries may touch. Every positive-area cell inside domain must be
 * covered exactly once by a region or explicitly non-foundable unassigned area.
 */
export function validateGeographyCoverage(map: SampleGeographyMap): void {
  const domain = geometryPieces(coverageGeometry(map.coverage));
  const assigned: GeographicPolygonCoordinates[] = [...map.boundaries, ...map.unassigned]
    .flatMap(boundary => [...geometryPieces(boundary.geometry)]);
  visitGeographyCells([...domain, ...assigned], (occupied, point) => {
    const inDomain = occupied.slice(0, domain.length).some(Boolean);
    const count = occupied.slice(domain.length).filter(Boolean).length;
    const location = `${point[0]},${point[1]}`;
    if (count > 1) throw new Error(`Geography overlap at ${location}`);
    if (!inDomain && count > 0) throw new Error(`Geography outside coverage domain at ${location}`);
    if (inDomain && count === 0) throw new Error(`Geography coverage gap at ${location}`);
  });
}