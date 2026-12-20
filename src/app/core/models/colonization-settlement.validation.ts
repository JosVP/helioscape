import type {
  CloudSettlementRecord, OrdinarySettlementRecord, RegionalOrCloudSettlementRecord,
  SecondaryFocusAllocation, SettlementFocus, SettlementTier,
} from './colonization-settlement.model';
import {
  hasContractKeys, isContractId, isContractObject, isFiniteQuantity,
  isIdentityPopulation, isPopulationCount,
} from './colonization-contract-validation';

export function isSettlementFocus(value: unknown): value is SettlementFocus {
  return value === 'agriculture' || value === 'mining' || value === 'city';
}

export function isSettlementTier(value: unknown): value is SettlementTier {
  return value === 'pioneer' || value === 'established'
    || value === 'developed' || value === 'highly_developed';
}

export function isSecondaryFocusAllocation(value: unknown): value is SecondaryFocusAllocation {
  return isContractObject(value)
    && hasContractKeys(value, ['focus', 'assignedPopulation', 'activationPrimaryPopulation', 'splitRemainder'])
    && isSettlementFocus(value['focus']) && isPopulationCount(value['assignedPopulation'])
    && isPopulationCount(value['activationPrimaryPopulation'])
    && (value['splitRemainder'] === 0 || value['splitRemainder'] === 1 || value['splitRemainder'] === 2);
}

export function isOrdinarySettlementRecord(value: unknown): value is OrdinarySettlementRecord {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'id', 'name', 'planetId',
    'population', 'progress', 'regionId', 'environment', 'primaryFocus', 'foundedYear', 'secondaryFocus'])
    || value['kind'] !== 'ordinary' || !isIdentityPopulation(value)
    || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus')
    || !isContractId(value['regionId']) || !isFiniteQuantity(value['foundedYear'])
    || !isSettlementFocus(value['primaryFocus'])) return false;
  const environment = value['environment'];
  if (environment !== 'surface' && environment !== 'coastal' && environment !== 'underwater') return false;
  if (value['planetId'] === 'mars' && environment !== 'surface') return false;
  if (environment === 'underwater' && value['primaryFocus'] === 'mining') return false;
  const secondary = value['secondaryFocus'];
  if (secondary === null) return true;
  if (!isSecondaryFocusAllocation(secondary) || secondary.focus === value['primaryFocus']
    || (environment === 'underwater' && secondary.focus === 'mining')) return false;
  const total = value['population'];
  if (!isPopulationCount(total) || secondary.activationPrimaryPopulation > total) return false;
  const increments = total - secondary.activationPrimaryPopulation;
  const target = Math.ceil(secondary.activationPrimaryPopulation / 2);
  const afterFill = Math.max(0, increments - target);
  return secondary.assignedPopulation === Math.min(increments, target) + Math.floor(afterFill / 3)
    && secondary.splitRemainder === afterFill % 3;
}

export function isCloudSettlementRecord(value: unknown): value is CloudSettlementRecord {
  return isContractObject(value) && hasContractKeys(value,
    ['kind', 'id', 'name', 'planetId', 'population', 'progress', 'siteId', 'primaryFocus', 'foundedYear'])
    && value['kind'] === 'cloud' && value['planetId'] === 'venus' && isIdentityPopulation(value)
    && isContractId(value['siteId']) && isFiniteQuantity(value['foundedYear'])
    && (value['primaryFocus'] === 'agriculture' || value['primaryFocus'] === 'city');
}

export function isRegionalOrCloudSettlementRecord(value: unknown): value is RegionalOrCloudSettlementRecord {
  return isOrdinarySettlementRecord(value) || isCloudSettlementRecord(value);
}