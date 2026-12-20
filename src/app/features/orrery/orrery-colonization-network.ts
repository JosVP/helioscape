import type { OrdinarySettlementRecord } from '@app/core/models';
import type { RegionReachGraph } from '@app/core/models/colonization-reach.model';

type NetworkSettlement = Pick<OrdinarySettlementRecord, 'id' | 'planetId' | 'regionId'>;

export interface ColonizationNetworkEdge {
  readonly fromId: string;
  readonly toId: string;
  readonly fromRegionId: string;
  readonly toRegionId: string;
}

export interface RegionalNetworkSettlement {
  readonly id: string;
  readonly regionId: string;
}

/** Resolve the visible ordinary network without assigning a persistent parent. */
export function resolveColonizationNetwork(map: RegionReachGraph,
  settlements: readonly NetworkSettlement[]): readonly ColonizationNetworkEdge[] {
  const ordinary = settlements.filter(city => city.planetId === map.planetId)
    .map(city => ({ id: city.id, regionId: city.regionId }));
  return resolveRegionalNetwork(map, ordinary);
}

export function resolveRegionalNetwork(map: RegionReachGraph,
  settlements: readonly RegionalNetworkSettlement[]): readonly ColonizationNetworkEdge[] {
  const graph = new Map(map.regions.map(region => [region.id, region.neighborRegionIds]));
  const ordinary = [...settlements].sort((a, b) => a.id.localeCompare(b.id));
  const occupied = new Set(ordinary.map(city => city.regionId));
  const edges: ColonizationNetworkEdge[] = [];
  for (let left = 0; left < ordinary.length; left += 1) {
    const from = ordinary[left];
    if (!graph.has(from.regionId)) {
      throw new Error(`Unknown network region for settlement ${from.id}`);
    }
    for (let right = left + 1; right < ordinary.length; right += 1) {
      const to = ordinary[right];
      if (!graph.has(to.regionId)) {
        throw new Error(`Unknown network region for settlement ${to.id}`);
      }
      const toRegionId = to.regionId;
      const neighbors = graph.get(from.regionId) ?? [];
      const direct = neighbors.includes(toRegionId);
      const intermediates = neighbors.filter(id => graph.get(id)?.includes(toRegionId));
      if (!direct && (intermediates.length === 0 || intermediates.some(id => occupied.has(id)))) {
        continue;
      }
      edges.push({ fromId: from.id, toId: to.id,
        fromRegionId: from.regionId, toRegionId: to.regionId });
    }
  }
  return edges;
}
