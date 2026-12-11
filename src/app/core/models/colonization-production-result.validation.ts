import { hasContractKeys, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import { isColonyResourceAmounts } from './colonization-economy.validation';
import { FOCUS_RESOURCE } from './colonization-production.model';
import type { ProductionPreparationFailure, RoleProductionResult, SecondaryPotentialCapResult,
  SettlementProductionResult } from './colonization-production.model';
import { isSettlementTier } from './colonization-settlement.validation';
import { addEconomyAmounts, withEconomyArithmetic } from './colonization-economy-arithmetic';

export function isProductionPreparationFailure(value: unknown): value is ProductionPreparationFailure {
  if (!isContractObject(value) || !hasContractKeys(value, ['status', 'reason'])) return false;
  return value['status'] === 'rejected'
    ? value['reason'] === 'invalid_input' || value['reason'] === 'arithmetic_overflow'
      || value['reason'] === 'arithmetic_precision'
    : value['status'] === 'approval_required' && typeof value['reason'] === 'string'
      && ['economy_tuning', 'population_tuning', 'output_modifier',
        'cloud_development', 'secondary_potential', 'region_size', 'zero_star_size_policy'].includes(value['reason']);
}

export function isRoleProductionResult(value: unknown): value is RoleProductionResult {
  return isProductionPreparationFailure(value) || (isContractObject(value)
    && hasContractKeys(value, ['status', 'resource', 'annualProduction']) && value['status'] === 'ready'
    && Object.values(FOCUS_RESOURCE).some(resource => resource === value['resource'])
    && isFiniteQuantity(value['annualProduction']));
}

export function isSecondaryPotentialCapResult(value: unknown): value is SecondaryPotentialCapResult {
  return isProductionPreparationFailure(value) || (isContractObject(value)
    && hasContractKeys(value, ['status', 'annualProduction']) && value['status'] === 'ready'
    && isFiniteQuantity(value['annualProduction']));
}

export function isSettlementProductionResult(value: unknown): value is SettlementProductionResult {
  if (isProductionPreparationFailure(value)) return true;
  if (!isContractObject(value) || !hasContractKeys(value, ['status', 'tier', 'annualProduction',
    'primaryAnnualProduction', 'secondaryAnnualProduction']) || value['status'] !== 'ready'
    || !isSettlementTier(value['tier']) || !isColonyResourceAmounts(value['annualProduction'])
    || !isColonyResourceAmounts(value['primaryAnnualProduction'])
    || !isColonyResourceAmounts(value['secondaryAnnualProduction'])) return false;
  const total = value['annualProduction'];
  const primary = value['primaryAnnualProduction'];
  const secondary = value['secondaryAnnualProduction'];
  return withEconomyArithmetic(() => (['food', 'minerals', 'components'] as const)
    .every(resource => total[resource] === addEconomyAmounts(primary[resource], secondary[resource]))) === true;
}