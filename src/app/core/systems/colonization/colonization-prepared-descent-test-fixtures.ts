import type { PreparedDescentCandidateQuery, PreparedDescentCarryQuery,
  PreparedDescentClaim } from '../../models/colonization-prepared-descent.model';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import { applyCloudComponentArrival } from './colonization-prepared-cloud-arrival';
import { preparedCloudArrival, preparedCloudArrivalQuery } from './colonization-prepared-cloud-test-fixtures';

/** Actual prepared arrival proof; all three authored components arrive before founding. */
export function descentCloud(): CloudSettlementRecord {
  let state = preparedCloudArrivalQuery().state;
  let source: CloudSettlementRecord | null = null;
  for (let index = 0; index < 3; index += 1) {
    const result = applyCloudComponentArrival(preparedCloudArrivalQuery(state, preparedCloudArrival(index)));
    if (result.status !== 'proposed') throw new Error('Expected prepared cloud arrival proof');
    state = result.state;
    source = result.completionProposal;
  }
  if (source === null) throw new Error('Missing cloud completion proof');
  return structuredClone(source);
}

export function descentOrdinary(regionId = 'a', id = 'pioneer'): OrdinarySettlementRecord {
  return { kind: 'ordinary', planetId: 'venus', id, name: `Pioneer ${id}`, regionId,
    population: 1, foundedYear: 2100, primaryFocus: 'city', environment: 'surface', secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

/** Synthetic guard-valid five-region chain; no authored permission/gameplay approval. */
export function descentCandidate(anchored = false, regionId = 'e'): PreparedDescentCandidateQuery {
  const cloud = descentCloud();
  const ordinary = descentOrdinary();
  const regionIds = ['a', 'b', 'c', 'd', 'e'];
  return { currentCloudRecord: cloud, settlements: anchored ? [ordinary, cloud] : [cloud],
    destination: { planetId: 'venus', regionId, environment: 'surface' }, queryYear: 2300,
    requestedLandingYear: 2301, ownClaim: null, pendingDescentClaims: [],
    ordinaryEnvironmentPermission: { planetId: 'venus', regionId, environment: 'surface', eligibility: { eligible: true } },
    ordinaryReach: { graph: { planetId: 'venus', regions: regionIds.map((id, index) => ({ id, planetId: 'venus',
      neighborRegionIds: regionIds.filter((_, other) => Math.abs(index - other) === 1) })) },
    state: { residents: [...(anchored ? [{ kind: 'ordinary' as const, planetId: 'venus' as const,
      id: ordinary.id, regionId: ordinary.regionId }] : []), { kind: 'cloud', planetId: 'venus', id: cloud.id }],
    reservations: [] } } };
}

export function descentClaim(query: PreparedDescentCandidateQuery, reservationId = 'descent-1'): PreparedDescentClaim {
  return { kind: 'ordinary_descent', planetId: 'venus', reservationId, source: structuredClone(query.currentCloudRecord),
    destination: structuredClone(query.destination), queriedYear: query.queryYear,
    requestedLandingYear: query.requestedLandingYear };
}

export function claimedDescent(query = descentCandidate()): PreparedDescentCandidateQuery {
  if (query.ordinaryReach === null) throw new Error('Expected fixture reach');
  const claim = descentClaim(query);
  return { ...query, pendingDescentClaims: [claim], ownClaim: structuredClone(claim), ordinaryReach: {
    ...query.ordinaryReach, state: { ...query.ordinaryReach.state,
      reservations: [{ kind: 'ordinary_descent', planetId: 'venus', regionId: claim.destination.regionId,
        id: claim.reservationId }] } } };
}

export function descentCarryQuery(candidateQuery = descentCandidate()): PreparedDescentCarryQuery {
  return { candidateQuery, historicalCapitalSettlementId: candidateQuery.currentCloudRecord.id,
    historicalFacts: { firstMillion: null, centennials: { [candidateQuery.currentCloudRecord.id]: 2207 },
      firstSurfaceDescent: null, formerCapitalSettlementIds: [], capitalOvertaking: null } };
}