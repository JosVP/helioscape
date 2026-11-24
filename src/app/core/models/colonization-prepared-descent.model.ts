import type { ColonizationHistoricalFacts } from './colonization-history.model';
import type { RegionFoundingBlockedReason, PreparedRegionReachState } from './colonization-reach.model';
import type { CloudSettlementRecord, OrdinarySettlementEnvironment,
  RegionalOrCloudSettlementRecord } from './colonization-settlement.model';
import type { SettlerEnvironmentPermission,
  SettlerOrdinaryReachFacts } from './colonization-settler-target-query.model';

/** Ordinary descent only. Retaining altitude is not a descent; special projects are separate. */
export interface PreparedDescentDestination {
  readonly planetId: 'venus';
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
}

/** Complete UNFUNDED source snapshot and destination/date ownership, not a paid receipt. */
export interface PreparedDescentClaim {
  readonly kind: 'ordinary_descent';
  readonly planetId: 'venus';
  readonly reservationId: string;
  readonly source: CloudSettlementRecord;
  readonly destination: PreparedDescentDestination;
  readonly queriedYear: number;
  readonly requestedLandingYear: number;
}

/** Complete current Venus records, not filtered map selections. Null dependencies gate.
 * Permission is an explicit unapproved caller hypothesis, NEVER runtime authorization.
 * ownClaim is null for new candidates; existing references must prove the entire payload.
 */
export interface PreparedDescentCandidateQuery {
  readonly currentCloudRecord: CloudSettlementRecord;
  readonly settlements: readonly RegionalOrCloudSettlementRecord[];
  readonly destination: PreparedDescentDestination;
  readonly queryYear: number;
  readonly requestedLandingYear: number;
  readonly ordinaryReach: SettlerOrdinaryReachFacts | null;
  readonly ordinaryEnvironmentPermission: SettlerEnvironmentPermission | null;
  readonly pendingDescentClaims: readonly PreparedDescentClaim[];
  readonly ownClaim: PreparedDescentClaim | null;
}

export type DescentCandidateEligibility =
  | { readonly status: 'available'; readonly funding: 'unfunded';
      readonly permissionAuthority: 'caller_hypothesis'; readonly hops: number | null }
  | { readonly status: 'blocked'; readonly reason: RegionFoundingBlockedReason
      | 'environment_ineligible' | 'source_reserved'; readonly environmentReason?: string }
  | { readonly status: 'approval_required'; readonly reason: 'reach_facts' | 'environment_permission' }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' };

export interface PreparedDescentReservationQuery {
  readonly candidateQuery: PreparedDescentCandidateQuery;
  readonly reservationId: string;
}

export type PreparedDescentReservationResult =
  | { readonly status: 'proposed'; readonly funding: 'unfunded';
      readonly claim: PreparedDescentClaim; readonly reachStateProposal: PreparedRegionReachState }
  | Exclude<DescentCandidateEligibility, { readonly status: 'available' }>
  | { readonly status: 'rejected'; readonly reason: 'existing_claim' | 'duplicate_reservation_id' };

export interface PreparedDescentCarryQuery {
  readonly candidateQuery: PreparedDescentCandidateQuery;
  readonly historicalFacts: ColonizationHistoricalFacts;
  readonly historicalCapitalSettlementId: string | null;
}

export interface PreservedDescentCivicIdentity {
  readonly id: string;
  readonly name: string;
  readonly planetId: 'venus';
  readonly population: number;
  readonly foundedYear: number;
  readonly primaryFocus: CloudSettlementRecord['primaryFocus'];
  readonly originSiteId: string;
  readonly historicalFacts: ColonizationHistoricalFacts;
  readonly historicalCapitalSettlementId: string | null;
}

/** Not an OrdinarySettlementRecord: D7 tier/secondary treatment is still missing. */
export interface PreparedDescentCarry {
  readonly destination: PreparedDescentDestination;
  readonly descendedYear: number;
  readonly preservedCivic: PreservedDescentCivicIdentity;
  readonly landingPolicy: 'approval_required';
  readonly funding: 'unfunded';
}

export type PreparedDescentCarryResult =
  | { readonly status: 'proposed'; readonly proposal: PreparedDescentCarry }
  | Exclude<DescentCandidateEligibility, { readonly status: 'available' }>;