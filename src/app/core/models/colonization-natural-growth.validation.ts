import type { ColonyNaturalGrowthTuning, NaturalGrowthQuery } from './colonization-natural-growth.model';
import { hasContractKeys, isContractObject, isFiniteQuantity, isPopulationCount,
  isPositiveQuantity } from './colonization-contract-validation';
import { isColonyPopulationTuning } from './colonization-economy.validation';
import { isSettlementFocus } from './colonization-settlement.validation';
import { isHabitabilityStarCount } from './colonization-tier.validation';

export function isColonyNaturalGrowthTuning(value: unknown): value is ColonyNaturalGrowthTuning {
  if (!isContractObject(value) || !hasContractKeys(value, ['baseAnnualGrowthRate',
    'baseGrowthEase', 'habitabilityEasePerStar', 'diminishingExponent', 'growthByFocus'])
    || !isPositiveQuantity(value['baseAnnualGrowthRate']) || !isPositiveQuantity(value['baseGrowthEase'])
    || !isFiniteQuantity(value['habitabilityEasePerStar'])
    || !isPositiveQuantity(value['diminishingExponent'])) return false;
  const roles = value['growthByFocus'];
  return isContractObject(roles) && hasContractKeys(roles, ['agriculture', 'mining', 'city'])
    && ['agriculture', 'mining', 'city'].every(role => isPositiveQuantity(roles[role]));
}

export function isNaturalGrowthQuery(value: unknown): value is NaturalGrowthQuery {
  return isContractObject(value) && hasContractKeys(value,
    ['kind', 'population', 'habitabilityStars', 'primaryFocus'],
    ['populationTuning', 'growthTuning', 'roleModifier'])
    && value['kind'] === 'ordinary' && isPopulationCount(value['population'])
    && isHabitabilityStarCount(value['habitabilityStars']) && isSettlementFocus(value['primaryFocus'])
    && (!Object.hasOwn(value, 'populationTuning') || value['populationTuning'] === null
      || isColonyPopulationTuning(value['populationTuning']))
    && (!Object.hasOwn(value, 'growthTuning') || value['growthTuning'] === null
      || isColonyNaturalGrowthTuning(value['growthTuning']))
    && (!Object.hasOwn(value, 'roleModifier') || value['roleModifier'] === null
      || isPositiveQuantity(value['roleModifier']));
}