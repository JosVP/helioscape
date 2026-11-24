import type {
  ResearchOutpostProjectDefinition, SpecialProjectFunding, TerminatorProjectDefinition,
} from './colonization-special-project.model';
import {
  hasContractKeys, isContractId, isContractObject, isFiniteQuantity,
  isPopulationCount, isPositiveQuantity,
} from './colonization-contract-validation';

export function isSpecialProjectFunding(value: unknown): value is SpecialProjectFunding {
  if (!isContractObject(value) || !hasContractKeys(value, ['mercuryCost', 'durationYears'])
    || !isPositiveQuantity(value['durationYears'])) return false;
  const cost = value['mercuryCost'];
  const resources = ['commonOre', 'rareMetals', 'polarVolatiles'];
  return isContractObject(cost) && hasContractKeys(cost, resources)
    && resources.every(resource => isFiniteQuantity(cost[resource]));
}

export function isTerminatorProjectDefinition(value: unknown): value is TerminatorProjectDefinition {
  if (!isContractObject(value) || !hasContractKeys(value, ['routeId', 'unlockConditionId',
    'basePopulationCapacity', 'expansionPopulationCapacity', 'maximumExpansionModules',
    'commissioning', 'expansion']) || !isContractId(value['routeId'])
    || !isContractId(value['unlockConditionId']) || !isPopulationCount(value['basePopulationCapacity'])
    || value['basePopulationCapacity'] === 0 || !isPopulationCount(value['expansionPopulationCapacity'])
    || value['expansionPopulationCapacity'] === 0 || !isPopulationCount(value['maximumExpansionModules'])
    || !isSpecialProjectFunding(value['commissioning']) || !isSpecialProjectFunding(value['expansion'])) return false;
  const capacity = value['basePopulationCapacity']
    + value['expansionPopulationCapacity'] * value['maximumExpansionModules'];
  return Number.isSafeInteger(capacity);
}

export function isResearchOutpostProjectDefinition(value: unknown): value is ResearchOutpostProjectDefinition {
  return isContractObject(value) && hasContractKeys(value,
    ['siteId', 'unlockConditionId', 'population', 'discoveryDelayYears', 'commissioning'])
    && isContractId(value['siteId']) && isContractId(value['unlockConditionId'])
    && isPopulationCount(value['population']) && value['population'] > 0
    && isPositiveQuantity(value['discoveryDelayYears']) && isSpecialProjectFunding(value['commissioning']);
}