import type { RegionFoundingEligibility, RegionReachGraph } from '../../models/colonization-reach.model';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import { collectRegionHops, validateRegionReachGraph } from './colonization-reach-graph';

export interface AtmosphericReachResident {
  readonly id: string;
  readonly siteId: string;
}

export interface AtmosphericReachReservation {
  readonly id: string;
  readonly siteId: string;
}

/** Cloud-only two-step reach; ordinary and pending residents never become cloud anchors. */
export function getAtmosphericSiteEligibility(
  sites: readonly PreparedAtmosphericSiteDefinition[],
  residents: readonly AtmosphericReachResident[],
  reservations: readonly AtmosphericReachReservation[],
  targetSiteId: string,
): RegionFoundingEligibility {
  const graph: RegionReachGraph = { planetId: 'venus', regions: sites.map(site => ({
    id: site.definition.id, planetId: 'venus', neighborRegionIds: site.neighborSiteIds,
  })) };
  validateRegionReachGraph(graph);
  const siteIds = new Set(graph.regions.map(region => region.id));
  if (!siteIds.has(targetSiteId)) return { eligible: false, reason: 'unknown_target' };

  const residentIds = new Set<string>();
  const residentSites = new Set<string>();
  for (const resident of residents) {
    if (!resident.id || residentIds.has(resident.id) || !siteIds.has(resident.siteId)
      || residentSites.has(resident.siteId)) throw new Error('Invalid atmospheric reach resident.');
    residentIds.add(resident.id);
    residentSites.add(resident.siteId);
  }
  const reservationIds = new Set<string>();
  const reservedSites = new Set<string>();
  for (const reservation of reservations) {
    if (!reservation.id || reservationIds.has(reservation.id) || !siteIds.has(reservation.siteId)) {
      throw new Error('Invalid atmospheric reach reservation.');
    }
    reservationIds.add(reservation.id);
    if (reservedSites.has(reservation.siteId)) throw new Error('Invalid atmospheric reach reservation.');
    reservedSites.add(reservation.siteId);
  }
  if (residentSites.has(targetSiteId)) return { eligible: false, reason: 'occupied' };
  if (reservedSites.has(targetSiteId)) return { eligible: false, reason: 'reserved' };
  if (residentSites.size === 0 && reservations.length > 0) {
    return { eligible: false, reason: 'pending_network_root' };
  }
  if (residentSites.size === 0) return { eligible: true, hops: null };
  const reachable = collectRegionHops(graph, [...residentSites], 2)
    .find(entry => entry.regionId === targetSiteId);
  return reachable ? { eligible: true, hops: reachable.hops }
    : { eligible: false, reason: 'unreachable' };
}
