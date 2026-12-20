import type { GeographicGeometry, GeographicPosition } from './colonization-geometry.model';
import type { RegionNormalizationGroupId, RegionSizePlanetId } from './colonization-region-size.model';
import type { PhasePathVariant } from './terraforming-common.model';

export type MockSurfaceState = 'land' | 'future_coast' | 'coastal' | 'submerged';

export interface MockGeographyProjection {
  readonly phaseId: string;
  readonly pathVariant?: PhasePathVariant;
  readonly requiredChoiceIds?: readonly string[];
  readonly mineralsStars: number;
  readonly fertilityStars: number;
  readonly habitabilityStars: number;
  readonly biome: string;
  readonly surfaceState: MockSurfaceState;
  readonly flags: readonly string[];
}

export interface MockGeographyRegion {
  readonly id: string;
  readonly name: string;
  readonly neighborRegionIds: readonly string[];
  readonly normalizationGroupId: RegionNormalizationGroupId;
  readonly projections: readonly MockGeographyProjection[];
  readonly interiorAnchor: GeographicPosition;
  readonly geometry: GeographicGeometry;
}

export interface MockGeographyManifest {
  readonly id: string;
  readonly planetId: RegionSizePlanetId;
  readonly purpose: 'mock';
  readonly notice: string;
  readonly coordinateSystem: 'planar-equirectangular-degrees';
  readonly files: readonly string[];
}

export interface MockGeographyMap extends MockGeographyManifest {
  readonly regions: readonly MockGeographyRegion[];
}
