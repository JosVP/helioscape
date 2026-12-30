import type { ColonyResourceAmounts, ColonyResourceCoverage, PlanetEconomySnapshot } from './colonization-economy.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import { isRegionSizeTuning } from './colonization-region-size.validation';
import { hasContractKeys, isContractObject, isFiniteQuantity, isPopulationCount, isPositiveQuantity } from './colonization-contract-validation';

const resources = ['food', 'minerals', 'components'] as const;
const tiers = ['pioneer', 'established', 'developed', 'highly_developed'] as const;

export function isColonyResourceAmounts(value: unknown): value is ColonyResourceAmounts {
  return isContractObject(value) && hasContractKeys(value, resources)
    && resources.every(resource => isFiniteQuantity(value[resource]));
}

export function isColonyResourceCoverage(value: unknown): value is ColonyResourceCoverage {
  return isContractObject(value) && hasContractKeys(value, resources)
    && resources.every(resource => value[resource] === null || isFiniteQuantity(value[resource]));
}

export function isPlanetEconomySnapshot(value: unknown): value is PlanetEconomySnapshot {
  if (!isContractObject(value) || !hasContractKeys(value, ['planetId', 'year', 'annualProduction',
    'annualConsumption', 'annualSurplus', 'productionCoverage', 'reserveCapacity'])
    || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus')
    || !isFiniteQuantity(value['year']) || !isColonyResourceAmounts(value['annualProduction'])
    || !isColonyResourceAmounts(value['annualConsumption'])
    || !isColonyResourceAmounts(value['reserveCapacity'])
    || !isColonyResourceCoverage(value['productionCoverage'])) return false;
  const surplus = value['annualSurplus'];
  return isContractObject(surplus) && hasContractKeys(surplus, resources)
    && resources.every(resource => typeof surplus[resource] === 'number' && Number.isFinite(surplus[resource]));
}

export function isColonyEconomyTuning(value: unknown): value is ColonyEconomyTuning {
  if (!isContractObject(value) || !hasContractKeys(value, ['consumptionPerResidentYear',
    'productionPerResidentYear', 'starModifiers', 'tierModifiers', 'reserveCapacityConsumptionRatio', 'researchImprovements'])
    || !isColonyResourceAmounts(value['consumptionPerResidentYear'])
    || !isColonyResourceAmounts(value['productionPerResidentYear'])
    || !isPositiveQuantity(value['reserveCapacityConsumptionRatio'])) return false;
  const stars = value['starModifiers'];
  const tierModifiers = value['tierModifiers'];
  const starKeys = ['1', '2', '3', '4', '5'];
  const improvements = value['researchImprovements'];
  const improvementKeys = ['denseLivingGrowthMultiplier', 'molecularFabricationOutputMultiplier', 'foodSynthesisOutputMultiplier'];
  return isContractObject(stars) && hasContractKeys(stars, starKeys)
    && starKeys.every(key => isFiniteQuantity(stars[key]))
    && isContractObject(tierModifiers) && hasContractKeys(tierModifiers, tiers)
    && tiers.every(tier => isFiniteQuantity(tierModifiers[tier]))
    && isContractObject(improvements) && hasContractKeys(improvements, improvementKeys)
    && improvementKeys.every(key => isPositiveQuantity(improvements[key]) && improvements[key] >= 1);
}

export function isColonyPopulationTuning(value: unknown): value is ColonyPopulationTuning {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['softCapacityPerHabitabilityStar', 'zeroHabitabilitySealedCapacity', 'tierThresholds', 'regionSize'])
    || !isPositiveQuantity(value['softCapacityPerHabitabilityStar'])
    || !isPopulationCount(value['zeroHabitabilitySealedCapacity'])
    || value['zeroHabitabilitySealedCapacity'] === 0
    || !isRegionSizeTuning(value['regionSize'])) return false;
  const thresholds = value['tierThresholds'];
  if (!isContractObject(thresholds) || !hasContractKeys(thresholds, tiers.slice(1))) return false;
  const established = thresholds['established'];
  const developed = thresholds['developed'];
  const highlyDeveloped = thresholds['highly_developed'];
  return isPositiveQuantity(established) && isPositiveQuantity(developed)
    && isPositiveQuantity(highlyDeveloped) && established < developed
    && developed < highlyDeveloped && highlyDeveloped <= 1;
}