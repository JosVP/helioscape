import { hasContractKeys, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import type { ResourceIntervalFailure, ResourceIntervalResult } from './colonization-reserves.model';

export function isResourceIntervalFailure(value: unknown): value is ResourceIntervalFailure {
  return isContractObject(value) && hasContractKeys(value, ['status', 'reason'])
    && (value['status'] === 'rejected'
      ? value['reason'] === 'invalid_input' || value['reason'] === 'arithmetic_overflow'
        || value['reason'] === 'arithmetic_precision'
      : value['status'] === 'approval_required' && value['reason'] === 'reserve_capacity_shrink');
}

export function isResourceIntervalResult(value: unknown): value is ResourceIntervalResult {
  if (isResourceIntervalFailure(value)) return true;
  const quantities = ['endingStock', 'capacity', 'intervalProduction', 'intervalConsumption',
    'uncoveredImports', 'wastedOutput', 'localSupplyConsumedByCosts'];
  return isContractObject(value) && hasContractKeys(value, ['status', 'annualNet', 'intervalNet', ...quantities])
    && value['status'] === 'ready' && quantities.every(key => isFiniteQuantity(value[key]))
    && ['annualNet', 'intervalNet'].every(key => typeof value[key] === 'number' && Number.isFinite(value[key]))
    && (value['endingStock'] as number) <= (value['capacity'] as number);
}