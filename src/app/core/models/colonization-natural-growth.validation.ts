import type { CloudNaturalGrowthQuery, ColonyNaturalGrowthTuning, NaturalGrowthQuery,
  TerminatorNaturalGrowthQuery } from './colonization-natural-growth.model';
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

export function isCloudNaturalGrowthQuery(value: unknown): value is CloudNaturalGrowthQuery {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['kind', 'population', 'incomingResidents', 'hardCapacity'], ['growthTuning'])
    || value['kind'] !== 'cloud' || !isPopulationCount(value['population'])
    || !isPopulationCount(value['incomingResidents']) || !isPopulationCount(value['hardCapacity'])
    || value['hardCapacity'] === 0 || value['population'] > value['hardCapacity']
    || value['incomingResidents'] > value['hardCapacity'] - value['population']) return false;
  return !Object.hasOwn(value, 'growthTuning') || value['growthTuning'] === null
    || isColonyNaturalGrowthTuning(value['growthTuning']);
}

export function isTerminatorNaturalGrowthQuery(value: unknown): value is TerminatorNaturalGrowthQuery {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['kind', 'population', 'incomingResidents', 'capacity'], ['growthTuning'])
    || value['kind'] !== 'terminator' || !isPopulationCount(value['population'])
    || !isPopulationCount(value['incomingResidents']) || !isPopulationCount(value['capacity'])
    || value['capacity'] === 0 || value['population'] > value['capacity']
    || value['incomingResidents'] > value['capacity'] - value['population']) return false;
  return !Object.hasOwn(value, 'growthTuning') || value['growthTuning'] === null
    || isColonyNaturalGrowthTuning(value['growthTuning']);
}