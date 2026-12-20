import type { PlanetColonizationState } from '@app/core/models';
import type { PreparedRegionReachState, RegionFoundingEligibility, RegionReachGraph,
  ReachResident } from '../../models/colonization-reach.model';
import { getRegionFoundingEligibility } from './colonization-reach';
import type { OrdinaryReachReservation } from '../../models/colonization-reach.model';

export function getCurrentOrdinaryRegionEligibility(graph: RegionReachGraph,
  state: PlanetColonizationState, regionId: string,
  excludedReservationId?: string,
  transportReservations: readonly OrdinaryReachReservation[] = []): RegionFoundingEligibility {
  const reachState = toPreparedReachState(state, excludedReservationId, transportReservations);
  const hasOrdinaryAnchor = reachState.residents.some(resident => resident.kind === 'ordinary');
  if (!hasOrdinaryAnchor && reachState.reservations.length > 0) {
    return { eligible: false, reason: 'pending_network_root' };
  }
  return getRegionFoundingEligibility({
    graph,
    state: reachState,
    request: { kind: 'ordinary_founding', planetId: graph.planetId, regionId },
    environmentEligibility: () => ({ eligible: true }),
  });
}

function toPreparedReachState(state: PlanetColonizationState,
  excludedReservationId?: string,
  transportReservations: readonly OrdinaryReachReservation[] = []): PreparedRegionReachState {
  const residents: ReachResident[] = [];
  for (const settlement of Object.values(state.settlements)) {
    if (settlement.kind === 'ordinary') {
      residents.push({ id: settlement.id, planetId: settlement.planetId,
        kind: 'ordinary', regionId: settlement.regionId });
    } else {
      residents.push({ id: settlement.id, planetId: settlement.planetId,
        kind: 'cloud' });
    }
  }
  const foundingReservations = state.commitments.flatMap(commitment =>
    commitment.kind === 'founding'
      ? [{ id: commitment.settlementId, kind: 'ordinary_founding' as const,
        planetId: commitment.planetId, regionId: commitment.regionId }]
      : []);
  const descentReservations = Object.entries(state.venusTransitions).flatMap(([settlementId, transition]) =>
    (transition.status === 'planned' || transition.status === 'committed') &&
      (transition.path === 'terrestrial' || transition.path === 'marine') &&
      transition.destinationRegionId !== null
      ? [{ id: settlementId, kind: 'ordinary_descent' as const,
        planetId: 'venus' as const, regionId: transition.destinationRegionId }]
      : []);
  const reservations: OrdinaryReachReservation[] = [...foundingReservations, ...descentReservations]
    .filter(reservation => reservation.id !== excludedReservationId);
  reservations.push(...transportReservations);
  return { residents, reservations };
}
