/** Planar equirectangular degrees, NOT GeoJSON geodesics. Longitude comes first.
 * Dateline crossings must be split at +/-180; no segment may wrap >180 degrees.
 * Explicit horizontal pole edges at latitude +/-90 are ordinary planar edges.
 * No implicit seam/pole stitching, picking or rendering contract. Spherical footprint
 * integration belongs to systems/colonization/colonization-spherical-area.ts;
 * it preserves these mapped straight segments, not great-circle chords.
 */
export type GeographicPosition = readonly [longitude: number, latitude: number];
export type GeographicRing = readonly GeographicPosition[];
export type GeographicPolygonCoordinates = readonly GeographicRing[];

export interface GeographicPolygon {
  readonly type: 'Polygon';
  /** First ring exterior; remaining rings holes. Winding is not significant. */
  readonly coordinates: GeographicPolygonCoordinates;
}

export interface GeographicMultiPolygon {
  readonly type: 'MultiPolygon';
  readonly coordinates: readonly GeographicPolygonCoordinates[];
}

export type GeographicGeometry = GeographicPolygon | GeographicMultiPolygon;

export interface RegionBoundary {
  readonly id: string;
  readonly regionId: string;
  readonly geometry: GeographicGeometry;
  /** Strictly inside one piece, outside every hole; presentation only. */
  readonly interiorAnchor: GeographicPosition;
}

export interface GeographicBounds {
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
}

export interface BoundsCoverageDomain {
  readonly type: 'bounds';
  readonly bounds: GeographicBounds;
}

export interface PolygonCoverageDomain {
  readonly type: 'geometry';
  readonly geometry: GeographicGeometry;
}

export type GeographicCoverageDomain = BoundsCoverageDomain | PolygonCoverageDomain;

export interface UnassignedGeography {
  readonly id: string;
  readonly foundable: false;
  readonly reason: string;
  readonly geometry: GeographicGeometry;
}