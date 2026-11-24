import type { OrdinaryReachReservation, RegionFoundingQuery,
  RegionReachReserveResult } from '../../models/colonization-reach.model';
import { getRegionFoundingEligibility } from '../../systems/colonization/colonization-reach';
import { isContractId } from '../../models/colonization-contract-validation';

/** Preparation-only atomic decision over latest supplied facts, not a live state mutation.
 * No release/edit/cancel API: future completion must create a real ordinary at this target.
 */
export function reserveOrdinaryRegion(query: RegionFoundingQuery,
  reservationId: string): RegionReachReserveResult {
  const eligibility = getRegionFoundingEligibility(query);
  if (!isContractId(reservationId)) throw new Error('Reach reservation requires an ID');
  if (query.state.reservations.some((entry) => entry.id === reservationId)) {
    return { accepted: false, state: query.state, reason: 'duplicate_reservation_id' };
  }
  if (!eligibility.eligible) return { accepted: false, state: query.state,
    reason: eligibility.reason, ...('environmentReason' in eligibility
      ? { environmentReason: eligibility.environmentReason } : {}) };
  const reservation: OrdinaryReachReservation = Object.freeze({ id: reservationId,
    kind: query.request.kind, planetId: query.request.planetId,
    regionId: query.request.regionId });
  return { accepted: true, state: Object.freeze({
    residents: Object.freeze(query.state.residents.map((resident) => Object.freeze({ ...resident }))),
    reservations: Object.freeze([...query.state.reservations.map((entry) =>
      Object.freeze({ ...entry })), reservation]),
  }) };
}