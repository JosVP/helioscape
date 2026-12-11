/** Provisional editable scaling; contains no authored reference areas or permissions. */
export interface RegionSizeTuning {
  readonly relationship: 'square-root';
  readonly minimumMultiplier: number;
  readonly maximumMultiplier: number;
}

export type RegionNormalizationGroupId =
  | 'mars-surface-coastal'
  | 'venus-surface-coastal'
  | 'venus-underwater';
export type RegionSizePlanetId = 'mars' | 'venus';
export type RegionSizeCategory = 'small' | 'medium' | 'large';

/** Stable authored identities, independent of current projections and eligibility. */
export interface RegionNormalizationMembership {
  readonly mapId: string;
  readonly planetId: RegionSizePlanetId;
  readonly regionId: string;
  readonly groupId: RegionNormalizationGroupId;
}

/** Expected WHOLE ordinary group, never selected, loaded or eligible boundary coverage. */
export interface RegionNormalizationGroup {
  readonly id: RegionNormalizationGroupId;
  readonly mapId: string;
  readonly planetId: RegionSizePlanetId;
  readonly regionIds: readonly string[];
}

/** Authored complete ordinary roster and its exact partition; excludes nonordinary sites.
 * Structural validity does not prove real-map authority or complete geometry. The catalog
 * must independently verify every expected boundary before deriving any group result.
 */
export interface RegionNormalizationRoster {
  readonly mapId: string;
  readonly planetId: RegionSizePlanetId;
  readonly ordinaryRegionIds: readonly string[];
  readonly groups: readonly RegionNormalizationGroup[];
  readonly memberships: readonly RegionNormalizationMembership[];
}

export interface ReadyRegionSizeRead extends RegionNormalizationMembership {
  readonly status: 'ready';
  readonly steradians: number;
  readonly medianSteradians: number;
  readonly multiplier: number;
  readonly category: RegionSizeCategory;
}

export type RegionSizeUnavailableReason = 'missing-geometry' | 'incomplete-group'
  | 'absent-authority' | 'invalid-geometry' | 'invalid-area'
  | 'unsupported-precision' | 'invalid-tuning';

export interface UnavailableRegionSizeRead extends RegionNormalizationMembership {
  readonly status: 'unavailable';
  readonly reason: RegionSizeUnavailableReason;
}

/** Derived descriptive facts only: no eligibility, capacity, save facts or permission. */
export type RegionSizeRead = ReadyRegionSizeRead | UnavailableRegionSizeRead;