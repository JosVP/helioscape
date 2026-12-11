import type { GeographicGeometry, GeographicRing } from './colonization-geometry.model';
import { rectangleGeometry, rectangleRing } from './colonization-geography-test-fixtures';

export { rectangleGeometry, rectangleRing };

/** Analytical unit-sphere band rectangle; use only synthetic mapped inputs. */
export function sphericalBandArea(west: number, south: number, east: number, north: number): number {
  const radians = Math.PI / 180;
  // Sine-difference identity also gives stable analytical expectations for tiny polar bands.
  return (east - west) * radians * 2 * Math.cos((north / 2 + south / 2) * radians)
    * Math.sin((north - south) * radians / 2);
}

export function polygonGeometry(exterior: GeographicRing, ...holes: GeographicRing[]): GeographicGeometry {
  return { type: 'Polygon', coordinates: [exterior, ...holes] };
}

export function reverseGeometry(geometry: GeographicGeometry): GeographicGeometry {
  return geometry.type === 'Polygon'
    ? { type: 'Polygon', coordinates: geometry.coordinates.map(ring => [...ring].reverse()) }
    : { type: 'MultiPolygon', coordinates: geometry.coordinates.map(piece =>
      piece.map(ring => [...ring].reverse())) };
}