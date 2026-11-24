import type { OrdinaryReachRequest, PreparedRegionReachState,
  RegionReachGraph } from '../../models/colonization-reach.model';
import { isContractId } from '../../models/colonization-contract-validation';

export function validateOrdinaryReachRequest(request: OrdinaryReachRequest): void {
  if (!isContractId(request.planetId) || !isContractId(request.regionId) || !['ordinary_founding', 'ordinary_descent']
    .includes(request.kind)) throw new Error('Malformed ordinary reach request');
}

/** Caller validates graph first. Pending root is inferred, never a redundant flag. */
export function validatePreparedRegionReachState(graph: RegionReachGraph,
  state: PreparedRegionReachState): void {
  const regions = new Set(graph.regions.map((region) => region.id));
  const residentIds = new Set<string>();
  const occupied = new Set<string>();
  let roots = 0;
  for (const resident of state.residents) {
    if (!isContractId(resident.id) || resident.planetId !== graph.planetId || residentIds.has(resident.id)
      || !['ordinary', 'cloud', 'terminator', 'outpost'].includes(resident.kind)) {
      throw new Error('Malformed or duplicate reach resident');
    }
    residentIds.add(resident.id);
    if (resident.kind === 'ordinary') {
      if (!isContractId(resident.regionId)) throw new Error('Ordinary reach resident requires a region');
      roots += 1;
    }
    if (resident.regionId != null) {
      if (!regions.has(resident.regionId) || occupied.has(resident.regionId)) {
        throw new Error('Unknown or occupied resident region');
      }
      occupied.add(resident.regionId);
    }
  }
  const reservationIds = new Set<string>();
  const targets = new Set<string>();
  for (const reservation of state.reservations) {
    validateOrdinaryReachRequest(reservation);
    if (!isContractId(reservation.id) || reservation.planetId !== graph.planetId
      || !regions.has(reservation.regionId) || reservationIds.has(reservation.id)
      || targets.has(reservation.regionId) || occupied.has(reservation.regionId)) {
      throw new Error('Malformed, duplicate or occupied reach reservation');
    }
    reservationIds.add(reservation.id);
    targets.add(reservation.regionId);
  }
  if (roots === 0 && state.reservations.length > 1) {
    throw new Error('More than one pending ordinary network root');
  }
}