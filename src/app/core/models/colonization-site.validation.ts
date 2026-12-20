import type {
  CloudSiteDefinition, ResearchOutpostRecord, ResearchOutpostSiteDefinition, TerminatorCityRecord,
} from './colonization-site.model';
import {
  hasContractKeys, isContractArray, isContractId, isContractObject, isContractPlanetId, isFiniteQuantity,
  isIdentityPopulation, isPopulationCount,
} from './colonization-contract-validation';
import { isResearchOutpostPlanetId } from './colonization-outpost-world';
import {
  isResearchOutpostProjectDefinition, isTerminatorProjectDefinition,
} from './colonization-special-project.validation';
import { isTerminatorPropulsionState } from './terminator-propulsion.validation';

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
    ['kind', 'id', 'name', 'planetId', 'population', 'progress', 'routeId', 'commissionedYear',
      'expansionModules', 'propulsion'])
    || value['kind'] !== 'terminator' || value['planetId'] !== 'venus' || !isIdentityPopulation(value)
    || !isContractId(value['routeId']) || !isFiniteQuantity(value['commissionedYear'])
    || !isPopulationCount(value['expansionModules']) || !isTerminatorPropulsionState(value['propulsion'])) return false;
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
    && isContractId(value['id']) && typeof value['planetId'] === 'string'
    && isResearchOutpostPlanetId(value['planetId'])
    && isContractId(value['regionId']) && isContractId(value['discoveryEventId']);
}

export function isResearchOutpostRecord(value: unknown, definition?: unknown): value is ResearchOutpostRecord {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'id', 'name', 'planetId', 'population',
    'progress', 'siteId', 'establishedYear', 'findings'])
    || value['kind'] !== 'outpost' || !isIdentityPopulation(value, true)
    || typeof value['planetId'] !== 'string' || !isResearchOutpostPlanetId(value['planetId'])
    || !isContractId(value['siteId'])
    || !isSafeYear(value['establishedYear']) || !isOutpostFindings(value['findings'])) return false;
  const findings = value['findings'];
  if (new Set(findings.map(finding => finding.id)).size !== findings.length
    || new Set(findings.map(finding => finding.cultureEventId)).size !== findings.length
    || findings[0]?.dueYear <= value['establishedYear']
    || findings.some((finding, index) => index > 0
      && finding.dueYear <= (findings[index - 1]?.dueYear ?? -1))) return false;
  if (definition === undefined) return true;
  return isResearchOutpostProjectDefinition(definition) && definition.siteId === value['siteId']
    && definition.population === value['population']
    && Math.abs(findings[0].dueYear - value['establishedYear'] - definition.discoveryDelayYears)
      <= definition.findingVariationYears;
}

function isOutpostFindings(value: unknown): value is ResearchOutpostRecord['findings'] {
  return isContractArray(value) && value.length >= 2 && value.every(item => {
    if (!isContractObject(item) || !hasContractKeys(item,
      ['id', 'cultureEventId', 'dueYear', 'completedYear'])
      || !isContractId(item['id']) || !isContractId(item['cultureEventId'])
      || !isSafeYear(item['dueYear'])) return false;
    const completedYear = item['completedYear'];
    return completedYear === null || isSafeYear(completedYear) && completedYear === item['dueYear'];
  });
}

function isSafeYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}