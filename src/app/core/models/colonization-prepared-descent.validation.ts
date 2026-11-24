import type { PreparedDescentCandidateQuery, PreparedDescentClaim,
  PreparedDescentDestination } from './colonization-prepared-descent.model';
import { hasContractKeys, isContractId, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isCloudSettlementRecord, isRegionalOrCloudSettlementRecord } from './colonization-settlement.validation';
import { isSettlerEnvironmentPermission, isSettlerOrdinaryReachFacts } from './colonization-settler-reach.validation';
import { hasCoherentDescentFacts } from './colonization-prepared-descent-facts';

export function isPreparedDescentDestination(value: unknown): value is PreparedDescentDestination {
  return isContractObject(value) && hasContractKeys(value, ['planetId', 'regionId', 'environment'])
    && value['planetId'] === 'venus' && isContractId(value['regionId'])
    && (value['environment'] === 'surface' || value['environment'] === 'coastal'
      || value['environment'] === 'underwater');
}

export function isPreparedDescentClaim(value: unknown): value is PreparedDescentClaim {
  return isContractObject(value) && hasContractKeys(value, ['kind', 'planetId', 'reservationId',
    'source', 'destination', 'queriedYear', 'requestedLandingYear'])
    && value['kind'] === 'ordinary_descent' && value['planetId'] === 'venus'
    && isContractId(value['reservationId']) && isCloudSettlementRecord(value['source'])
    && isPreparedDescentDestination(value['destination']) && isFiniteQuantity(value['queriedYear'])
    && isFiniteQuantity(value['requestedLandingYear'])
    && value['queriedYear'] >= value['source'].foundedYear
    && value['requestedLandingYear'] >= value['queriedYear'];
}

/** Validate every descriptor and record BEFORE coherence, own exclusion or dependency gates. */
export function isPreparedDescentCandidateQuery(value: unknown): value is PreparedDescentCandidateQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['currentCloudRecord', 'settlements',
    'destination', 'queryYear', 'requestedLandingYear', 'ordinaryReach',
    'ordinaryEnvironmentPermission', 'pendingDescentClaims', 'ownClaim'])
    || !isCloudSettlementRecord(value['currentCloudRecord'])
    || !isEconomyDataArray(value['settlements']) || !value['settlements'].every(isRegionalOrCloudSettlementRecord)
    || !isPreparedDescentDestination(value['destination']) || !isFiniteQuantity(value['queryYear'])
    || !isFiniteQuantity(value['requestedLandingYear'])
    || value['queryYear'] < value['currentCloudRecord'].foundedYear
    || value['requestedLandingYear'] < value['queryYear']
    || value['ordinaryReach'] !== null && !isSettlerOrdinaryReachFacts(value['ordinaryReach'])
    || value['ordinaryEnvironmentPermission'] !== null
      && !isSettlerEnvironmentPermission(value['ordinaryEnvironmentPermission'])
    || !isEconomyDataArray(value['pendingDescentClaims'])
    || !value['pendingDescentClaims'].every(isPreparedDescentClaim)
    || value['ownClaim'] !== null && !isPreparedDescentClaim(value['ownClaim'])) return false;
  const query = value as unknown as PreparedDescentCandidateQuery;
  return hasCoherentDescentFacts(query);
}