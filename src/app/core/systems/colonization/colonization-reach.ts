import type { RegionFoundingEligibility,
  RegionFoundingQuery } from '../../models/colonization-reach.model';
import { collectRegionHops, validateRegionReachGraph } from './colonization-reach-graph';
import { validateOrdinaryReachRequest,
  validatePreparedRegionReachState } from './colonization-reach-state';

/** Shared by ordinary founding and descent; never derives world eligibility from stars. */
export function getRegionFoundingEligibility(query: RegionFoundingQuery):
RegionFoundingEligibility {
  const { graph, state, request, environmentEligibility } = query;
  validateRegionReachGraph(graph);
  validatePreparedRegionReachState(graph, state);
  validateOrdinaryReachRequest(request);
  const target = graph.regions.find((region) => region.id === request.regionId);
  if (!target || request.planetId !== graph.planetId) {
    return { eligible: false, reason: 'unknown_target' };
  }
  if (state.residents.some((resident) => resident.regionId === target.id)) {
    return { eligible: false, reason: 'occupied' };
  }
  const anchors = state.residents.filter((resident) => resident.kind === 'ordinary')
    .flatMap((resident) => resident.regionId == null ? [] : [resident.regionId]);
  // Even a second request for the same first target is a competing network root.
  if (anchors.length === 0 && state.reservations.length > 0) {
    return { eligible: false, reason: 'pending_network_root' };
  }
  if (state.reservations.some((reservation) => reservation.regionId === target.id)) {
    return { eligible: false, reason: 'reserved' };
  }
  const environment = environmentEligibility(target, request);
  if (!environment.eligible) return { eligible: false, reason: 'environment_ineligible',
    environmentReason: environment.reason };
  if (anchors.length === 0) return { eligible: true, hops: null };
  const reachable = collectRegionHops(graph, anchors, 2)
    .find((entry) => entry.regionId === target.id);
  return reachable ? { eligible: true, hops: reachable.hops }
    : { eligible: false, reason: 'unreachable' };
}