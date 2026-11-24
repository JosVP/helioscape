import type {
  CloudSiteDefinition, ResearchOutpostRecord, ResearchOutpostSiteDefinition, TerminatorCityRecord,
} from './colonization-site.model';
import {
  hasContractKeys, isContractArray, isContractId, isContractObject, isContractPlanetId, isFiniteQuantity,
  isIdentityPopulation, isPopulationCount,
} from './colonization-contract-validation';
import {
  isResearchOutpostProjectDefinition, isTerminatorProjectDefinition,
} from './colonization-special-project.validation';

export function isCloudSiteDefinition(value: unknown): value is CloudSiteDefinition {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['kind', 'id', 'planetId', 'characteristics', 'allowedFocuses'])
    || value['kind'] !== 'cloud_site' || value['planetId'] !== 'venus' || !isContractId(value['id'])) return false;
  const traits = value['characteristics'];
  const focuses = value['allowedFocuses'];
  return isContractObject(traits) && hasContractKeys(traits, ['fertility', 'habitability', 'minerals'])
    && traits['fertility'] === 3 && traits['habitability'] === 3 && traits['minerals'] === 0
    && isContractArray(focuses) && focuses.length === 2 && new Set(focuses).size === 2
    && focuses.every((focus: unknown) => focus === 'agriculture' || focus === 'city');
}

/** Optional definition validates authored capacity; no definition supplies no default cap. */
export function isTerminatorCityRecord(value: unknown, definition?: unknown): value is TerminatorCityRecord {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['kind', 'id', 'name', 'planetId', 'population', 'routeId', 'commissionedYear', 'expansionModules'])
    || value['kind'] !== 'terminator' || value['planetId'] !== 'venus' || !isIdentityPopulation(value)
    || !isContractId(value['routeId']) || !isFiniteQuantity(value['commissionedYear'])
    || !isPopulationCount(value['expansionModules'])) return false;
  if (definition === undefined) return true;
  if (!isTerminatorProjectDefinition(definition) || definition.routeId !== value['routeId']
    || value['expansionModules'] > definition.maximumExpansionModules) return false;
  const capacity = definition.basePopulationCapacity
    + value['expansionModules'] * definition.expansionPopulationCapacity;
  return isPopulationCount(value['population']) && value['population'] <= capacity;
}

export function isResearchOutpostSiteDefinition(value: unknown): value is ResearchOutpostSiteDefinition {
  return isContractObject(value) && hasContractKeys(value,
    ['kind', 'id', 'planetId', 'regionId', 'discoveryEventId']) && value['kind'] === 'outpost_site'
    && isContractId(value['id']) && isContractPlanetId(value['planetId'])
    && isContractId(value['regionId']) && isContractId(value['discoveryEventId']);
}

export function isResearchOutpostRecord(value: unknown, definition?: unknown): value is ResearchOutpostRecord {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'id', 'name', 'planetId', 'population',
    'siteId', 'establishedYear', 'discoveryDueYear', 'discoveryCompletedYear'])
    || value['kind'] !== 'outpost' || !isIdentityPopulation(value) || !isContractId(value['siteId'])
    || !isFiniteQuantity(value['establishedYear']) || !isFiniteQuantity(value['discoveryDueYear'])
    || value['discoveryDueYear'] <= value['establishedYear']) return false;
  const completed = value['discoveryCompletedYear'];
  if (completed !== null && (!isFiniteQuantity(completed) || completed < value['discoveryDueYear'])) return false;
  if (definition === undefined) return true;
  return isResearchOutpostProjectDefinition(definition) && definition.siteId === value['siteId']
    && definition.population === value['population']
    && value['discoveryDueYear'] === value['establishedYear'] + definition.discoveryDelayYears;
}