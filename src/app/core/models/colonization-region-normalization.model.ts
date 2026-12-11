import type { ReadyRegionSizeRead, RegionNormalizationGroup,
  RegionNormalizationMembership, RegionSizeUnavailableReason } from './colonization-region-size.model';

/** Strict complete-group input: stable authored identity plus raw unit-sphere area. */
export interface RegionSizeAreaMember extends RegionNormalizationMembership {
  readonly steradians: number;
}

/** Immutable descriptive preparation only; grants no map authority or gameplay permission. */
export interface ReadyRegionSizeGroup {
  readonly status: 'ready';
  readonly group: RegionNormalizationGroup;
  readonly medianSteradians: number;
  readonly lowerCutSteradians: number;
  readonly upperCutSteradians: number;
  readonly regions: readonly ReadyRegionSizeRead[];
}

/** A valid group identity is retained even when its complete facts cannot be derived. */
export interface UnavailableRegionSizeGroup {
  readonly status: 'unavailable';
  readonly group: RegionNormalizationGroup;
  readonly reason: RegionSizeUnavailableReason;
}

export type RegionSizeGroupResult = ReadyRegionSizeGroup | UnavailableRegionSizeGroup;