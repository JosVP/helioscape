import type { SampleGeographyMap } from './colonization-geography.model';
import type { GeographyReferenceContext } from './colonization-recommendation.model';
import type { RegionSizeGroupResult } from './colonization-region-normalization.model';
import type { RegionNormalizationRoster, RegionSizePlanetId, RegionSizeRead } from './colonization-region-size.model';

export type RegionSizeSnapshotPurpose = 'sample' | 'real-map-unavailable';

export interface SampleRegionSizeSnapshot {
  readonly purpose: 'sample';
  readonly mapId: string;
  readonly planetId: RegionSizePlanetId;
  readonly map: SampleGeographyMap;
  readonly references: GeographyReferenceContext;
  readonly roster: RegionNormalizationRoster;
}

/** Explicitly absent real-map authority. No fabricated boundary or production parser. */
export interface UnavailableRealRegionSizeSnapshot {
  readonly purpose: 'real-map-unavailable';
  readonly mapId: string;
  readonly planetId: RegionSizePlanetId;
  readonly roster: RegionNormalizationRoster;
}

export type PreparedRegionSizeSnapshot = SampleRegionSizeSnapshot | UnavailableRealRegionSizeSnapshot;

/** Purpose survives every read; numerical readiness never means founding permission.
 * Composition preserves the strict 10-A RegionSizeRead discriminant/guard unchanged.
 */
export interface PreparedRegionSizeRead {
  readonly purpose: RegionSizeSnapshotPurpose;
  readonly read: RegionSizeRead;
}

export interface PreparedRegionSizeGroupRead {
  readonly purpose: RegionSizeSnapshotPurpose;
  readonly result: RegionSizeGroupResult;
}