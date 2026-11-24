import { hasContractKeys, isContractObject, isFiniteQuantity,
  isPositiveQuantity } from './colonization-contract-validation';
import type { ResourceIntervalQuery } from './colonization-reserves.model';

export function isResourceIntervalQuery(value: unknown): value is ResourceIntervalQuery {
  const quantities = ['startingStock', 'annualProduction', 'annualConsumption', 'elapsedYears', 'additionalCosts'];
  return isContractObject(value)
    && hasContractKeys(value, [...quantities, 'reserveCapacityConsumptionRatio'])
    && quantities.every(key => isFiniteQuantity(value[key]))
    && isPositiveQuantity(value['reserveCapacityConsumptionRatio']);
}