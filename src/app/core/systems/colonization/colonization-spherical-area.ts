import { validateGeographicGeometry } from '../../models/colonization-geometry.validation';
import type { GeographicPolygonCoordinates } from '../../models/colonization-geometry.model';
import { integrateSphericalRing, sumAreaIntegrals } from './colonization-spherical-area-math';
import type { AreaIntegral } from './colonization-spherical-area-math';

export interface ReadySphericalRegionArea {
  readonly status: 'ready';
  readonly steradians: number;
}

export interface RejectedSphericalRegionArea {
  readonly status: 'rejected';
  readonly reason: 'invalid-geometry' | 'invalid-area' | 'unsupported-precision';
}

export type SphericalRegionAreaResult = ReadySphericalRegionArea | RejectedSphericalRegionArea;

function integratePolygon(rings: GeographicPolygonCoordinates): AreaIntegral {
  return sumAreaIntegrals(rings.map((ring, index) => {
    const integral = integrateSphericalRing(ring);
    return { value: (index === 0 ? 1 : -1) * Math.abs(integral.value),
      errorEstimate: integral.errorEstimate };
  }));
}

/** Unit-sphere footprint of existing mapped lon/lat segments; radius cancels in
 * within-planet normalization. No wrap, stitch, complement, gameplay epsilon,
 * reference median, permissions, state or cache. Invalid topology is never repaired.
 * Integrating each straight segment gives deltaLon * sin(midLat) * sinc(deltaLat/2).
 * Exterior magnitude minus hole magnitudes, then disjoint piece sum.
 */
export function getSphericalRegionArea(geometry: unknown): SphericalRegionAreaResult {
  try {
    validateGeographicGeometry(geometry);
  } catch {
    return { status: 'rejected', reason: 'invalid-geometry' };
  }
  const pieces = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const integrals = pieces.map(integratePolygon);
  if (integrals.some(area => !Number.isFinite(area.value) || area.value <= 0)) {
    return { status: 'rejected', reason: 'invalid-area' };
  }
  if (integrals.some(area => area.value <= area.errorEstimate)) {
    return { status: 'rejected', reason: 'unsupported-precision' };
  }
  const total = sumAreaIntegrals(integrals);
  if (!Number.isFinite(total.value) || total.value <= 0 || total.value > 4 * Math.PI) {
    return { status: 'rejected', reason: 'invalid-area' };
  }
  if (!Number.isFinite(total.errorEstimate) || total.value <= total.errorEstimate) {
    return { status: 'rejected', reason: 'unsupported-precision' };
  }
  return { status: 'ready', steradians: total.value };
}