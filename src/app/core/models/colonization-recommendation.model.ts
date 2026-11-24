import type { PlanetId } from './planet.model';

/** Authored explanation only. Does not grant eligibility, choose focus or rank. */
export interface RegionRecommendation {
  readonly mapId: string;
  readonly planetId: PlanetId;
  readonly regionId: string;
  readonly reason: string;
  readonly order: number;
  readonly profileId?: string;
  readonly pathId?: string;
}

/** Supplied identities, not guessed from current runtime/generated sites. */
export interface GeographyReferenceIdentity {
  readonly id: string;
  readonly planetId: PlanetId;
}

export interface GeographyPathIdentity extends GeographyReferenceIdentity {
  /** Required when validating a recommendation scoped to both profile and path. */
  readonly profileIds?: readonly string[];
}

export interface GeographyReferenceContext {
  readonly planetIds: readonly PlanetId[];
  readonly profiles?: readonly GeographyReferenceIdentity[];
  readonly paths?: readonly GeographyPathIdentity[];
  readonly projections?: readonly GeographyReferenceIdentity[];
  readonly cloudSites?: readonly GeographyReferenceIdentity[];
  readonly pointsOfInterest?: readonly GeographyReferenceIdentity[];
}