import {
  hasContractKeys, isContractObject, isFiniteQuantity, isPositiveQuantity,
} from './colonization-contract-validation';
import type {
  DysonPanelCostPerBatch, DysonPanelFundingQuery, DysonPanelFundingResult, DysonPanelFundingTuning,
} from './colonization-dyson-funding.model';
import type { ResourceStore } from './mercury-state.model';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const COSTS = ['commonOre', 'rareMetals'] as const;
const TIERS = ['basic', 'mid', 'hardened'] as const;

export function isDysonPanelFundingTuning(value: unknown): value is DysonPanelFundingTuning {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'replenishmentTargets', 'costPerFourTrillionPanels',
  ]) || !isPositiveResourceStore(value['replenishmentTargets'])) return false;
  const costs = value['costPerFourTrillionPanels'];
  return isContractObject(costs) && hasContractKeys(costs, TIERS)
    && TIERS.every(tier => isPanelCost(costs[tier]));
}

export function isDysonPanelFundingQuery(value: unknown): value is DysonPanelFundingQuery {
  return isContractObject(value) && hasContractKeys(value, [
    'requestedPanelCount', 'resources', 'replenishmentTargets', 'costPerFourTrillionPanels',
  ]) && typeof value['requestedPanelCount'] === 'number'
    && Number.isSafeInteger(value['requestedPanelCount']) && value['requestedPanelCount'] >= 0
    && isResourceStore(value['resources']) && isResourceStore(value['replenishmentTargets'])
    && isPanelCost(value['costPerFourTrillionPanels']);
}

export function isDysonPanelFundingResult(value: unknown): value is DysonPanelFundingResult {
  if (!isContractObject(value)) return false;
  if (value['status'] === 'rejected') {
    return hasContractKeys(value, ['status', 'reason'])
      && (value['reason'] === 'invalid_input' || value['reason'] === 'arithmetic_overflow');
  }
  return value['status'] === 'ready' && hasContractKeys(value, [
    'status', 'requestedPanelCount', 'fundedPanelCount', 'stoppedForReplenishmentTarget',
    'payment', 'remainingResources',
  ]) && isSafeCount(value['requestedPanelCount']) && isSafeCount(value['fundedPanelCount'])
    && value['fundedPanelCount'] <= value['requestedPanelCount']
    && typeof value['stoppedForReplenishmentTarget'] === 'boolean'
    && isResourceStore(value['payment']) && isResourceStore(value['remainingResources'])
    && value['payment']['polarVolatiles'] === 0;
}

function isPanelCost(value: unknown): value is DysonPanelCostPerBatch {
  return isContractObject(value) && hasContractKeys(value, COSTS)
    && COSTS.every(resource => isPositiveQuantity(value[resource])
      && Number.isSafeInteger(value[resource]));
}

function isResourceStore(value: unknown): value is Readonly<ResourceStore> {
  return isContractObject(value) && hasContractKeys(value, RESOURCES)
    && RESOURCES.every(resource => isFiniteQuantity(value[resource])
      && Number.isSafeInteger(value[resource]));
}

function isPositiveResourceStore(value: unknown): value is Readonly<ResourceStore> {
  return isResourceStore(value) && RESOURCES.every(resource => value[resource] > 0);
}

function isSafeCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
