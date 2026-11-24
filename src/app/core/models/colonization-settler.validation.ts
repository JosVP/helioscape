import type { HypotheticalSettlerFlight, PreparedSettlerTarget,
  PreparedUnfundedSettlerDraft, SettlerAccountingQuery } from './colonization-settler.model';
import { hasContractKeys, isContractId, isContractObject, isPopulationCount,
  isPositiveQuantity } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isSettlementFocus } from './colonization-settlement.validation';

export function isPreparedSettlerTarget(value: unknown): value is PreparedSettlerTarget {
  if (!isContractObject(value)) return false;
  const base = ['kind', 'planetId', 'settlementId'];
  // Check descriptors before reading even the discriminant.
  if (!hasContractKeys(value, base, ['projectId', 'settlementName', 'regionId',
    'environment', 'primaryFocus', 'investmentPresetId', 'name', 'siteId'])
    || !isContractId(value['settlementId'])
    || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus')) return false;
  if (value['kind'] === 'existing_settlement') return hasContractKeys(value, base);
  if (!isContractId(value['projectId']) || !isInvestmentPresetId(value['investmentPresetId'])) return false;
  if (value['kind'] === 'cloud_project') return hasContractKeys(value,
    [...base, 'projectId', 'name', 'siteId', 'primaryFocus', 'investmentPresetId'])
    && value['planetId'] === 'venus' && isContractId(value['name']) && isContractId(value['siteId'])
    && (value['primaryFocus'] === 'agriculture' || value['primaryFocus'] === 'city');
  const environment = value['environment'];
  return value['kind'] === 'ordinary_founding' && hasContractKeys(value,
    [...base, 'projectId', 'settlementName', 'regionId', 'environment', 'primaryFocus', 'investmentPresetId'])
    && isContractId(value['settlementName']) && isContractId(value['regionId'])
    && isSettlementFocus(value['primaryFocus'])
    && (environment === 'surface' || environment === 'coastal' || environment === 'underwater')
    && (value['planetId'] !== 'mars' || environment === 'surface')
    && (environment !== 'underwater' || value['primaryFocus'] !== 'mining');
}

export function isInvestmentPresetId(value: unknown): boolean {
  return value === 'basic' || value === 'standard' || value === 'accelerated';
}

export function isPreparedUnfundedSettlerDraft(value: unknown): value is PreparedUnfundedSettlerDraft {
  return isContractObject(value) && hasContractKeys(value, ['id', 'target', 'settlers'])
    && isContractId(value['id']) && isPreparedSettlerTarget(value['target'])
    && isPopulationCount(value['settlers']);
}

export function isHypotheticalSettlerFlight(value: unknown): value is HypotheticalSettlerFlight {
  return isContractObject(value) && hasContractKeys(value,
    ['id', 'allocationId', 'target', 'settlers', 'launchedYear', 'arrivalYear', 'propulsionMode'])
    && isContractId(value['id']) && isContractId(value['allocationId'])
    && isPreparedSettlerTarget(value['target']) && isPopulationCount(value['settlers'])
    && value['settlers'] > 0 && isPositiveQuantity(value['launchedYear'])
    && isPositiveQuantity(value['arrivalYear']) && value['launchedYear'] <= value['arrivalYear']
    && (value['propulsionMode'] === 'chemical' || value['propulsionMode'] === 'fusion');
}

/** Kind/world scope prevents delimiter collisions and conflation of different operations. */
export function getSettlerTargetIdentity(target: PreparedSettlerTarget): string {
  return JSON.stringify([target.planetId, target.kind, target.kind === 'existing_settlement'
    ? target.settlementId : target.projectId]);
}

export function isSettlerAccountingQuery(value: unknown): value is SettlerAccountingQuery {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['unallocatedOnEarth', 'allocations', 'inFlight', 'residentPopulation'])
    || !isPopulationCount(value['unallocatedOnEarth']) || !isPopulationCount(value['residentPopulation'])
    || !isEconomyDataArray(value['allocations']) || !isEconomyDataArray(value['inFlight'])
    || !value['allocations'].every(isPreparedUnfundedSettlerDraft)
    || !value['inFlight'].every(isHypotheticalSettlerFlight)) return false;
  const allocations = value['allocations'];
  const flights = value['inFlight'];
  return new Set(allocations.map(item => item.id)).size === allocations.length
    && new Set(allocations.map(item => getSettlerTargetIdentity(item.target))).size === allocations.length
    && new Set(flights.map(item => item.id)).size === flights.length
    && new Set(flights.map(item => item.allocationId)).size === flights.length
    && flights.every(flight => !allocations.some(draft => draft.id === flight.allocationId));
}