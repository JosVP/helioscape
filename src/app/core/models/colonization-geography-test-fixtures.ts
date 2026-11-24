import sampleJson from '../../../../public/data/colonization/samples/synthetic-chain.json';
import referencesJson from '../../../../public/data/colonization/samples/synthetic-references.json';
import type { SampleGeographyMap } from './colonization-geography.model';
import { validateGeographyReferenceContext } from './colonization-geography-references.validation';
import type { GeographicGeometry, GeographicPosition,
  GeographicRing } from './colonization-geometry.model';
import { parseSampleGeographyMap } from './colonization-geography.validation';
import type { GeographyReferenceContext } from './colonization-recommendation.model';

export function geographyFixture(): typeof sampleJson { return structuredClone(sampleJson); }

export function geographyReferences(): GeographyReferenceContext {
  const value = structuredClone(referencesJson);
  validateGeographyReferenceContext(value);
  return value;
}

export function rectangleRing(west: number, south: number, east: number, north: number): GeographicRing {
  return [[west, south], [east, south], [east, north], [west, north], [west, south]];
}

export function rectangleGeometry(west: number, south: number, east: number, north: number): GeographicGeometry {
  return { type: 'Polygon', coordinates: [rectangleRing(west, south, east, north)] };
}

/** Synthetic fixture only: copies non-geometric text from sample JSON. */
export function singleRegionSample(geometry: GeographicGeometry, anchor: GeographicPosition,
  coverage: GeographicGeometry = geometry): SampleGeographyMap {
  const { map } = parseSampleGeographyMap(geographyFixture(), geographyReferences());
  const { recommendations: _recommendations, ...base } = map;
  return { ...base, id: 'sample-single', coverage: { type: 'geometry', geometry: coverage },
    regions: [{ ...map.regions[0], neighborRegionIds: [] }],
    boundaries: [{ ...map.boundaries[0], geometry, interiorAnchor: anchor }], unassigned: [] };
}

export const CONCAVE_SAMPLE_RING: GeographicRing = [
  [0, 0], [6, 0], [6, 6], [4, 6], [4, 2], [2, 2], [2, 6], [0, 6], [0, 0],
];