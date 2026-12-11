import type { ColonyNaturalGrowthTuning, NaturalGrowthQuery } from './colonization-natural-growth.model';
import { hasContractKeys, isContractObject, isFiniteQuantity, isPopulationCount,
  isPositiveQuantity } from './colonization-contract-validation';
import { isColonyPopulationTuning } from './colonization-economy.validation';
import { isSettlementFocus } from './colonization-settlement.validation';
import { isHabitabilityStarCount } from './colonization-tier.validation';
import { hasValidOrdinarySizeFacts } from './colonization-population-capacity.validation';

export function isColonyNaturalGrowthTuning(value: unknown): value is ColonyNaturalGrowthTuning {
  if (!isContractObject(value) || !hasContractKeys(value, ['baseAnnualGrowthRate',
    'baseGrowthEase', 'habitabilityEasePerStar'])
    || !isPositiveQuantity(value['baseAnnualGrowthRate']) || !isPositiveQuantity(value['baseGrowthEase'])
    || !isFiniteQuantity(value['habitabilityEasePerStar'])) return false;
  return true;
}

export function isNaturalGrowthQuery(value: unknown): value is NaturalGrowthQuery {
  return isContractObject(value) && hasContractKeys(value,
    ['kind', 'planetId', 'regionId', 'regionSize', 'population', 'habitabilityStars', 'primaryFocus'],
    ['populationTuning', 'growthTuning'])
    && value['kind'] === 'ordinary' && isPopulationCount(value['population'])
    && hasValidOrdinarySizeFacts(value)
    && isHabitabilityStarCount(value['habitabilityStars']) && isSettlementFocus(value['primaryFocus'])
    && (!Object.hasOwn(value, 'populationTuning') || value['populationTuning'] === null
      || isColonyPopulationTuning(value['populationTuning']))
    && (!Object.hasOwn(value, 'growthTuning') || value['growthTuning'] === null
      || isColonyNaturalGrowthTuning(value['growthTuning']));
}