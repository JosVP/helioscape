import type { OrdinaryReachRequestKind, PreparedRegionReachState, ReachResident,
  RegionFoundingQuery, RegionReachGraph } from '../../models/colonization-reach.model';
import type { OrdinarySettlementRecord } from '../../models/colonization-settlement.model';

export const reachGraph: RegionReachGraph = Object.freeze({ planetId: 'venus',
  regions: Object.freeze([
    ['a', ['b']], ['b', ['a', 'c']], ['c', ['b', 'd']], ['d', ['c']], ['island', []],
  ].map(([id, neighbors]) => {
    if (typeof id !== 'string' || !Array.isArray(neighbors)) throw new Error('Invalid fixture');
    return Object.freeze({ id, planetId: 'venus' as const,
      neighborRegionIds: Object.freeze(neighbors) });
  })) });

/** Full prepared record demonstrates structural compatibility; tier intentionally absent. */
export const ordinaryResident: OrdinarySettlementRecord = Object.freeze({
  id: 'pioneer', kind: 'ordinary', name: 'Pioneer', planetId: 'venus', regionId: 'a',
  environment: 'surface', primaryFocus: 'city', population: 1, foundedYear: 0,
  secondaryFocus: null,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
});

export const emptyReachState: PreparedRegionReachState = Object.freeze({
  residents: Object.freeze([]), reservations: Object.freeze([]),
});

export function reachState(residents: readonly ReachResident[]): PreparedRegionReachState {
  return Object.freeze({ residents: Object.freeze([...residents]), reservations: Object.freeze([]) });
}

export function reachQuery(regionId: string, state = emptyReachState,
  kind: OrdinaryReachRequestKind = 'ordinary_founding'): RegionFoundingQuery {
  return Object.freeze({ graph: reachGraph, state,
    request: Object.freeze({ kind, planetId: 'venus', regionId }),
    environmentEligibility: () => ({ eligible: true as const }),
  });
}