import type {
  ResearchOutpostProjectDefinition, SpecialProjectFunding, TerminatorBasePackageDefinition,
  TerminatorProjectDefinition,
} from './colonization-special-project.model';
import {
  hasContractKeys, isContractId, isContractObject, isFiniteQuantity,
  isContractArray, isPopulationCount, isPositiveQuantity,
} from './colonization-contract-validation';

const TERMINATOR_BASE_PACKAGE_IDS: readonly TerminatorBasePackageDefinition['id'][] = [
  'route_propulsion', 'habitat_support', 'power_controls',
];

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
    'expansionComponentId', 'expansionDisplayName', 'expansionDescription', 'basePackages', 'expansion'])
    || !isContractId(value['routeId'])
    || !isContractId(value['unlockConditionId']) || !isPopulationCount(value['basePopulationCapacity'])
    || value['basePopulationCapacity'] === 0 || !isPopulationCount(value['expansionPopulationCapacity'])
    || value['expansionPopulationCapacity'] === 0 || !isPopulationCount(value['maximumExpansionModules'])
    || !isContractId(value['expansionComponentId']) || !isNonEmptyText(value['expansionDisplayName'])
    || !isNonEmptyText(value['expansionDescription'])
    || !isTerminatorBasePackages(value['basePackages']) || !isTerminatorFunding(value['expansion'])) return false;
  if (value['basePackages'].some(item => item.componentId === value['expansionComponentId'])) return false;
  const capacity = value['basePopulationCapacity']
    + value['expansionPopulationCapacity'] * value['maximumExpansionModules'];
  return Number.isSafeInteger(capacity);
}

function isTerminatorBasePackages(value: unknown): value is readonly TerminatorBasePackageDefinition[] {
  if (!isContractArray(value) || value.length !== TERMINATOR_BASE_PACKAGE_IDS.length) return false;
  const packageIds = new Set<TerminatorBasePackageDefinition['id']>();
  const componentIds = new Set<string>();
  const totals = { commonOre: 0, rareMetals: 0, polarVolatiles: 0, durationYears: 0 };
  for (const item of value) {
    if (!isTerminatorBasePackage(item) || packageIds.has(item.id) || componentIds.has(item.componentId)) return false;
    packageIds.add(item.id);
    componentIds.add(item.componentId);
    totals.commonOre += item.mercuryCost.commonOre;
    totals.rareMetals += item.mercuryCost.rareMetals;
    totals.polarVolatiles += item.mercuryCost.polarVolatiles;
    totals.durationYears += item.durationYears;
  }
  if (!TERMINATOR_BASE_PACKAGE_IDS.every(id => packageIds.has(id))) return false;
  return Object.values(totals).every(Number.isSafeInteger);
}

function isTerminatorBasePackage(value: unknown): value is TerminatorBasePackageDefinition {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'componentId', 'displayName', 'description', 'mercuryCost', 'durationYears'])
    || typeof value['id'] !== 'string' || !TERMINATOR_BASE_PACKAGE_IDS.some(id => id === value['id'])
    || !isContractId(value['componentId']) || !isNonEmptyText(value['displayName'])
    || !isNonEmptyText(value['description']) || !isTerminatorCost(value['mercuryCost'])) return false;
  const durationYears = value['durationYears'];
  return typeof durationYears === 'number' && Number.isSafeInteger(durationYears) && durationYears > 0;
}

function isTerminatorFunding(value: unknown): value is SpecialProjectFunding {
  return isSpecialProjectFunding(value) && isTerminatorCost(value.mercuryCost)
    && Number.isSafeInteger(value.durationYears);
}

function isTerminatorCost(value: unknown): boolean {
  if (!isContractObject(value) || !hasContractKeys(value, ['commonOre', 'rareMetals', 'polarVolatiles'])) {
    return false;
  }
  return ['commonOre', 'rareMetals', 'polarVolatiles'].every(resource => {
    const amount = value[resource];
    return typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0;
  });
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isResearchOutpostProjectDefinition(value: unknown): value is ResearchOutpostProjectDefinition {
  return isContractObject(value) && hasContractKeys(value,
    ['siteId', 'unlockConditionId', 'population', 'discoveryDelayYears', 'findingVariationYears', 'commissioning'])
    && isContractId(value['siteId']) && isContractId(value['unlockConditionId'])
    && isPopulationCount(value['population']) && value['population'] > 0
    && isPopulationCount(value['discoveryDelayYears']) && value['discoveryDelayYears'] > 0
    && isPopulationCount(value['findingVariationYears'])
    && value['discoveryDelayYears'] > value['findingVariationYears']
    && isSpecialProjectFunding(value['commissioning']);
}