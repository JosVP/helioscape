import type { PreparedDescentClaim,
  PreparedDescentReservationResult } from '../../models/colonization-prepared-descent.model';
import { hasContractKeys, isContractId, isContractObject } from '../../models/colonization-contract-validation';
import { isPreparedDescentCandidateQuery } from '../../models/colonization-prepared-descent.validation';
import { reserveOrdinaryRegion } from '../../services/game-state/colonization-reach-reservation.reducer';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { getDescentCandidateEligibility, getPreparedDescentReachQuery } from './colonization-prepared-descent-candidate';

/** NEW candidates only; fresh shared reserve decision. Never commits/cancels/debits root state.
 * Repeating a proposal against stale same-year facts is not a free atomic runtime commit.
 */
export function reservePreparedDescent(input: unknown): PreparedDescentReservationResult {
  if (!isContractObject(input) || !hasContractKeys(input, ['candidateQuery', 'reservationId'])
    || !isContractId(input['reservationId']) || !isPreparedDescentCandidateQuery(input['candidateQuery'])) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  const candidate = input['candidateQuery'];
  if (candidate.ownClaim !== null) return Object.freeze({ status: 'rejected', reason: 'existing_claim' });
  const eligibility = getDescentCandidateEligibility(candidate);
  if (eligibility.status !== 'available') return eligibility;
  const query = getPreparedDescentReachQuery(candidate);
  if (query === null) return Object.freeze({ status: 'approval_required', reason: 'reach_facts' });
  const reserved = reserveOrdinaryRegion(query, input['reservationId']);
  if (!reserved.accepted) {
    if (reserved.reason === 'duplicate_reservation_id') return Object.freeze({ status: 'rejected', reason: reserved.reason });
    return Object.freeze({ status: 'blocked', reason: reserved.reason,
      ...('environmentReason' in reserved ? { environmentReason: reserved.environmentReason } : {}) });
  }
  const claim: PreparedDescentClaim = { kind: 'ordinary_descent', planetId: 'venus',
    reservationId: input['reservationId'], source: candidate.currentCloudRecord,
    destination: candidate.destination, queriedYear: candidate.queryYear,
    requestedLandingYear: candidate.requestedLandingYear };
  return freezeColonizationContracts({ status: 'proposed', funding: 'unfunded',
    claim: structuredClone(claim), reachStateProposal: structuredClone(reserved.state) });
}