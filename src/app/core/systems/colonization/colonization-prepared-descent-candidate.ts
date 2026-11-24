import type { DescentCandidateEligibility } from '../../models/colonization-prepared-descent.model';
import type { RegionFoundingQuery } from '../../models/colonization-reach.model';
import { isPreparedDescentCandidateQuery } from '../../models/colonization-prepared-descent.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { getRegionFoundingEligibility } from './colonization-reach';

/** Preparation adapter validates complete ownership before removing only own reservation. */
export function getPreparedDescentReachQuery(query: unknown): RegionFoundingQuery | null {
  if (!isPreparedDescentCandidateQuery(query)) return null;
  const reach = query.ordinaryReach;
  if (reach === null) return null;
  const own = query.ownClaim;
  const facts = freezeColonizationContracts(structuredClone({ graph: reach.graph, state: own === null ? reach.state : {
    residents: reach.state.residents,
    reservations: reach.state.reservations.filter(reservation => reservation.id !== own.reservationId),
  }, environment: query.ordinaryEnvironmentPermission?.eligibility
    ?? { eligible: false as const, reason: 'missing_environment_permission' } }));
  return freezeColonizationContracts({ graph: facts.graph, state: facts.state,
    request: { kind: 'ordinary_descent', planetId: 'venus', regionId: query.destination.regionId },
    environmentEligibility: () => facts.environment });
}

/** Available means PREPARED and UNFUNDED under a supplied permission hypothesis only.
 * D7 landing policy is independent. No overall unlock, forecast or star threshold used.
 */
export function getDescentCandidateEligibility(input: unknown): DescentCandidateEligibility {
  if (!isPreparedDescentCandidateQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  if (input.pendingDescentClaims.some(claim => claim.source.id === input.currentCloudRecord.id
    && claim.reservationId !== input.ownClaim?.reservationId)) {
    return Object.freeze({ status: 'blocked', reason: 'source_reserved' });
  }
  const query = getPreparedDescentReachQuery(input);
  if (query === null) return Object.freeze({ status: 'approval_required', reason: 'reach_facts' });
  const eligibility = getRegionFoundingEligibility(query);
  if (!eligibility.eligible) {
    if (eligibility.reason === 'environment_ineligible') {
      if (input.ordinaryEnvironmentPermission === null) {
        return Object.freeze({ status: 'approval_required', reason: 'environment_permission' });
      }
      return Object.freeze({ status: 'blocked', reason: eligibility.reason,
        environmentReason: eligibility.environmentReason });
    }
    return Object.freeze({ status: 'blocked', reason: eligibility.reason });
  }
  return Object.freeze({ status: 'available', funding: 'unfunded',
    permissionAuthority: 'caller_hypothesis', hops: eligibility.hops });
}