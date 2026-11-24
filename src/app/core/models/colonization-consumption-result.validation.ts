import { hasContractKeys, isContractObject } from './colonization-contract-validation';
import type { ConsumptionPreparationFailure, OutpostConsumptionResult,
  PopulationConsumptionResult } from './colonization-consumption.model';
import { isColonyResourceAmounts } from './colonization-economy.validation';

export function isConsumptionPreparationFailure(value: unknown): value is ConsumptionPreparationFailure {
  if (!isContractObject(value) || !hasContractKeys(value, ['status', 'reason'])) return false;
  return value['status'] === 'rejected'
    ? value['reason'] === 'invalid_input' || value['reason'] === 'arithmetic_overflow'
      || value['reason'] === 'arithmetic_precision'
    : value['status'] === 'approval_required'
      && (value['reason'] === 'economy_tuning' || value['reason'] === 'outpost_import_tuning');
}

export function isPopulationConsumptionResult(value: unknown): value is PopulationConsumptionResult {
  return isConsumptionPreparationFailure(value) || (isContractObject(value)
    && hasContractKeys(value, ['status', 'annualConsumption']) && value['status'] === 'ready'
    && isColonyResourceAmounts(value['annualConsumption']));
}

export function isOutpostConsumptionResult(value: unknown): value is OutpostConsumptionResult {
  return isConsumptionPreparationFailure(value) || (isContractObject(value)
    && hasContractKeys(value, ['status', 'annualImports']) && value['status'] === 'ready'
    && isColonyResourceAmounts(value['annualImports']) && value['annualImports'].minerals === 0);
}