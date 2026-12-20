import type { TerminatorPropulsionState } from './terminator-propulsion.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';

const resourceKeys = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const orderStages = ['funding', 'funded', 'fabricating', 'in_transit', 'complete'];

export function isTerminatorPropulsionState(value: unknown): value is TerminatorPropulsionState {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'unitCount', 'failedUnit', 'failureCount', 'firstFailureYear', 'nextFailureYear',
    'robustResearchAvailableYear', 'robustResearchCompletedYear', 'upgraded', 'orders',
  ]) || value['unitCount'] !== 3 || !isNullableYear(value['firstFailureYear']) ||
    !isNullableYear(value['nextFailureYear']) || !isNullableYear(value['robustResearchAvailableYear']) ||
    !isNullableYear(value['robustResearchCompletedYear']) || !Number.isSafeInteger(value['failureCount']) ||
    (value['failureCount'] as number) < 0 || typeof value['upgraded'] !== 'boolean' ||
    ![null, 0, 1, 2].includes(value['failedUnit'] as number | null) ||
    !isContractArray(value['orders'])) return false;
  const orders = value['orders'];
  return orders.every(isOrder) &&
    new Set(orders.map(order => isContractObject(order) ? order['id'] : null)).size === orders.length &&
    (value['failedUnit'] === null || value['nextFailureYear'] === null) &&
    (!value['upgraded'] || (value['failedUnit'] === null && value['nextFailureYear'] === null));
}

function isOrder(value: unknown): boolean {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'kind', 'stage', 'cost', 'paid', 'debt', 'orderedYear', 'completedYear']) ||
    !isContractId(value['id']) || (value['kind'] !== 'repair' && value['kind'] !== 'upgrade') ||
    !orderStages.includes(String(value['stage'])) || !isYear(value['orderedYear']) ||
    !isNullableYear(value['completedYear']) || !isResourceStore(value['cost']) ||
    !isResourceStore(value['paid']) || !isResourceStore(value['debt'])) return false;
  const cost = value['cost'] as Record<string, number>;
  const paid = value['paid'] as Record<string, number>;
  const debt = value['debt'] as Record<string, number>;
  return resourceKeys.every(key => paid[key] + debt[key] === cost[key]) &&
    ((value['stage'] === 'complete') === (value['completedYear'] !== null)) &&
    (value['stage'] !== 'funding' || resourceKeys.some(key => debt[key] > 0)) &&
    (!['funded', 'fabricating', 'in_transit', 'complete'].includes(String(value['stage'])) ||
      resourceKeys.every(key => debt[key] === 0));
}

function isResourceStore(value: unknown): value is Record<string, number> {
  return isContractObject(value) && hasContractKeys(value, [...resourceKeys]) &&
    resourceKeys.every(key => Number.isSafeInteger(value[key]) && (value[key] as number) >= 0);
}

function isNullableYear(value: unknown): boolean {
  return value === null || isYear(value);
}

function isYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
