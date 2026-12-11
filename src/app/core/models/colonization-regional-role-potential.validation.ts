import { hasContractKeys, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import { isColonyEconomyTuning } from './colonization-economy.validation';
import { isProductionPreparationFailure } from './colonization-production-result.validation';
import type { RegionalRolePotentialQuery, RegionalRolePotentialResult } from './colonization-regional-role-potential.model';
import { isSettlementFocus } from './colonization-settlement.validation';
import { isHabitabilityStarCount } from './colonization-tier.validation';

export function isRegionalRolePotentialQuery(value: unknown): value is RegionalRolePotentialQuery {
  return isContractObject(value) && hasContractKeys(value, ['softCapacity', 'focus', 'matchingStars'],
    ['outputModifier', 'economyTuning']) && isFiniteQuantity(value['softCapacity'])
    && value['softCapacity'] > 0 && value['softCapacity'] <= Number.MAX_SAFE_INTEGER
    && isSettlementFocus(value['focus']) && isHabitabilityStarCount(value['matchingStars'])
    && (!Object.hasOwn(value, 'outputModifier') || value['outputModifier'] === null
      || isFiniteQuantity(value['outputModifier']))
    && (!Object.hasOwn(value, 'economyTuning') || value['economyTuning'] === null
      || isColonyEconomyTuning(value['economyTuning']));
}

export function isRegionalRolePotentialResult(value: unknown): value is RegionalRolePotentialResult {
  return isProductionPreparationFailure(value) || (isContractObject(value)
    && hasContractKeys(value, ['status', 'focus', 'fullRoleProductionPerYear']) && value['status'] === 'ready'
    && isSettlementFocus(value['focus']) && isFiniteQuantity(value['fullRoleProductionPerYear']));
}