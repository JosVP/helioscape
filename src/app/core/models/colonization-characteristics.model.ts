import type { AvailableRegionProjection,
  UnavailableRegionProjection } from './colonization-projection.model';

/** Read-only preparation: no production/tier inference, including zero-star cases. */
export interface RegionCharacteristicSnapshot {
  readonly fertilityStars: number;
  readonly habitabilityStars: number;
  readonly authoredMineralsStars: number;
  readonly effectiveMineralsStars: number;
  readonly mineralReason: 'authored' | 'underwater' | 'engineered_cloud_site';
  /** A prohibition, not affirmative environmental founding/focus permission. */
  readonly miningForbidden: boolean;
}

export interface AvailableRegionCharacteristics extends AvailableRegionProjection {
  readonly characteristics: RegionCharacteristicSnapshot;
}

export type RegionCharacteristicsLookup = AvailableRegionCharacteristics
  | UnavailableRegionProjection;