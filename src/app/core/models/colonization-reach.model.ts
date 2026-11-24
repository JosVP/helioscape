import type { PlanetId } from './planet.model';
import type { OrdinarySettlementRecord } from './colonization-settlement.model';

/** Preparation-only identities: no tiers, projections, distances or runtime state. */
export interface ReachRegionIdentity {
  readonly id: string;
  readonly planetId: PlanetId;
  readonly neighborRegionIds: readonly string[];
}

export interface RegionReachGraph {
  readonly planetId: PlanetId;
  readonly regions: readonly ReachRegionIdentity[];
}

export type OrdinaryReachResident = Pick<OrdinarySettlementRecord,
  'id' | 'kind' | 'planetId' | 'regionId'>;

export interface NonOrdinaryReachResident {
  readonly id: string;
  readonly kind: 'cloud' | 'terminator' | 'outpost';
  readonly planetId: PlanetId;
  /** Supplied by a future authored-site adapter when the site occupies a region. */
  readonly regionId?: string | null;
}

export type ReachResident = OrdinaryReachResident | NonOrdinaryReachResident;
export type OrdinaryReachRequestKind = 'ordinary_founding' | 'ordinary_descent';

export interface OrdinaryReachRequest {
  readonly kind: OrdinaryReachRequestKind;
  readonly planetId: PlanetId;
  readonly regionId: string;
}

export interface OrdinaryReachReservation extends OrdinaryReachRequest {
  readonly id: string;
}

/** Focused prepared facts only; not SerializedGameState or a live save contract. */
export interface PreparedRegionReachState {
  readonly residents: readonly ReachResident[];
  readonly reservations: readonly OrdinaryReachReservation[];
}

export type RegionEnvironmentEligibility =
  | { readonly eligible: true }
  | { readonly eligible: false; readonly reason: string };

/** Caller owns approved CURRENT environmental rules, never forecast-based eligibility. */
export type RegionEnvironmentEligibilityGate = (region: ReachRegionIdentity,
  request: OrdinaryReachRequest) => RegionEnvironmentEligibility;

export interface RegionFoundingQuery {
  readonly graph: RegionReachGraph;
  readonly state: PreparedRegionReachState;
  readonly request: OrdinaryReachRequest;
  readonly environmentEligibility: RegionEnvironmentEligibilityGate;
}

export type RegionFoundingBlockedReason = 'unknown_target' | 'occupied' | 'reserved'
  | 'pending_network_root' | 'unreachable';

export type RegionFoundingEligibility =
  | { readonly eligible: true; readonly hops: number | null }
  | { readonly eligible: false; readonly reason: RegionFoundingBlockedReason }
  | { readonly eligible: false; readonly reason: 'environment_ineligible';
      readonly environmentReason: string };

export interface RegionHop {
  readonly regionId: string;
  readonly hops: number;
}

export interface RegionGraphReport {
  readonly components: readonly (readonly string[])[];
  readonly disconnected: boolean;
}

export type RegionReachReserveResult =
  | { readonly accepted: true; readonly state: PreparedRegionReachState }
  | { readonly accepted: false; readonly state: PreparedRegionReachState;
      readonly reason: RegionFoundingBlockedReason | 'environment_ineligible'
        | 'duplicate_reservation_id'; readonly environmentReason?: string };