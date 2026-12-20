import type {
  PreparedResearchOutpostPlanetData, PreparedResearchOutpostSite, ResearchOutpostFindingDefinition,
} from './colonization-prepared-outpost.model';
import type { CultureEvent } from './culture-event.model';
import {
  hasContractKeys, isContractArray, isContractId, isContractObject, isPopulationCount,
} from './colonization-contract-validation';
import { isResearchOutpostSiteDefinition } from './colonization-site.validation';
import { isResearchOutpostProjectDefinition } from './colonization-special-project.validation';
import { isResearchOutpostPlanetId } from './colonization-outpost-world';

const OUTPOST_STAFF = 100;

export function isPreparedResearchOutpostPlanetData(value: unknown): value is PreparedResearchOutpostPlanetData {
  if (!isContractObject(value) || !hasContractKeys(value, ['purpose', 'notice', 'planetId', 'sites'],
    ['cultureEvents', 'destination'])
    || value['purpose'] !== 'poc' || !isNonEmptyText(value['notice'])
    || typeof value['planetId'] !== 'string' || !isResearchOutpostPlanetId(value['planetId'])
    || !isContractArray(value['sites'])
    || value['sites'].length === 0 || value['sites'].length > 5
    || !value['sites'].every(isPreparedResearchOutpostSite)
    || Object.hasOwn(value, 'cultureEvents') && !isOutpostCultureEvents(value['cultureEvents'])
    || Object.hasOwn(value, 'destination') && !isOutpostDestination(value['destination'], value['planetId'])
    || isOuterWorld(value['planetId']) && (!Object.hasOwn(value, 'cultureEvents')
      || !Object.hasOwn(value, 'destination'))) return false;
  const sites = value['sites'] as readonly PreparedResearchOutpostSite[];
  const eventIds = isContractArray(value['cultureEvents'])
    ? value['cultureEvents'].flatMap(event => isOutpostCultureEvent(event) ? [event.id] : []) : [];
  const findingEventIds = sites.flatMap(site => site.findings.map(finding => finding.cultureEventId));
  const destinationComponents = isContractObject(value['destination'])
    && isContractArray(value['destination']['requiredComponentIds'])
    ? value['destination']['requiredComponentIds'] : [];
  return sites.every(site => site.definition.planetId === value['planetId']
      && (!isOuterWorld(value['planetId']) || isOuterDeployment(site.deploymentPlatform)
        || isResearchMoon(value['planetId']) && site.deploymentPlatform === 'surface_outpost'))
    && new Set(sites.map(site => site.definition.id)).size === sites.length
    && new Set(sites.flatMap(site => site.findings.map(finding => finding.id))).size
      === sites.reduce((count, site) => count + site.findings.length, 0)
    && new Set(sites.flatMap(site => site.findings.map(finding => finding.cultureEventId))).size
      === sites.reduce((count, site) => count + site.findings.length, 0)
    && (!Object.hasOwn(value, 'cultureEvents')
      || eventIds.every(id => findingEventIds.includes(id))
        && (!isOuterWorld(value['planetId']) || eventIds.length === findingEventIds.length))
    && (!isOuterWorld(value['planetId']) || destinationComponents.length === sites.length
      && destinationComponents.every((id, index) => id === sites[index]?.componentId));
}

function isPreparedResearchOutpostSite(value: unknown): value is PreparedResearchOutpostSite {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['definition', 'project', 'displayName', 'description', 'position', 'hazardBand',
      'componentId', 'componentDisplayName', 'componentDescription', 'componentIcon',
      'includedSupportNeeds', 'findings'], ['deploymentPlatform'])
    || !isResearchOutpostSiteDefinition(value['definition'])
    || !isResearchOutpostProjectDefinition(value['project'])
    || !isNonEmptyText(value['displayName']) || !isNonEmptyText(value['description'])
    || !isOutpostPosition(value['position']) || !isHazardBand(value['hazardBand'])
    || !isContractId(value['componentId']) || !isNonEmptyText(value['componentDisplayName'])
    || !isNonEmptyText(value['componentDescription']) || !isNonEmptyText(value['componentIcon'])
    || !isIncludedSupportNeeds(value['includedSupportNeeds'])
    || Object.hasOwn(value, 'deploymentPlatform') && !isDeploymentPlatform(value['deploymentPlatform'])) return false;
  const rawFindings = value['findings'];
  if (!isContractArray(rawFindings) || rawFindings.length < 2 || !rawFindings.every(isFinding)) return false;
  const site = value['definition'];
  const project = value['project'];
  const findings = rawFindings.filter(isFinding);
  if (project.siteId !== site.id || project.population !== OUTPOST_STAFF
    || findings[0]?.yearsAfterCommissioning !== project.discoveryDelayYears
    || findings[0]?.cultureEventId !== site.discoveryEventId) return false;
  return findings.every((finding, index) => index === 0
    || finding.yearsAfterCommissioning - (findings[index - 1]?.yearsAfterCommissioning ?? 0)
      > 2 * project.findingVariationYears);
}

function isOutpostPosition(value: unknown): boolean {
  if (!isContractObject(value) || !hasContractKeys(value, ['latitudeDegrees', 'longitudeDegrees'])) return false;
  const latitude = value['latitudeDegrees'];
  const longitude = value['longitudeDegrees'];
  return isFiniteCoordinate(latitude) && latitude >= -90 && latitude <= 90
    && isFiniteCoordinate(longitude) && longitude >= -180 && longitude <= 180;
}

function isFiniteCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIncludedSupportNeeds(value: unknown): boolean {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['foodTonnesPerYear', 'componentsTonnesPerYear'])) return false;
  return isPopulationCount(value['foodTonnesPerYear']) && value['foodTonnesPerYear'] > 0
    && isPopulationCount(value['componentsTonnesPerYear']) && value['componentsTonnesPerYear'] > 0;
}

function isFinding(value: unknown): value is ResearchOutpostFindingDefinition {
  return isContractObject(value) && hasContractKeys(value,
    ['id', 'yearsAfterCommissioning', 'cultureEventId'])
    && isContractId(value['id']) && isPopulationCount(value['yearsAfterCommissioning'])
    && value['yearsAfterCommissioning'] > 0 && isContractId(value['cultureEventId']);
}

function isHazardBand(value: unknown): boolean {
  return value === 'supported' || value === 'hostile' || value === 'extreme';
}

function isOutpostCultureEvents(value: unknown): boolean {
  return isContractArray(value) && value.length > 0 && value.every(isOutpostCultureEvent)
    && new Set(value.map(event => isOutpostCultureEvent(event) ? event.id : '')).size === value.length;
}

function isOutpostCultureEvent(value: unknown): value is CultureEvent {
  return isContractObject(value) && hasContractKeys(value,
    ['id', 'title', 'narratorText', 'portrait', 'choices', 'tags', 'trigger', 'priority'],
    ['presentation', 'pauseGame'])
    && isContractId(value['id']) && isNonEmptyText(value['title'])
    && isNonEmptyText(value['narratorText']) && value['portrait']
      === '/assets/ai/portraits/colonization/outer-world-outpost-discovery.svg'
    && isContractArray(value['choices']) && value['choices'].length === 0
    && isContractArray(value['tags']) && value['tags'].length > 0
    && value['tags'].every(tag => tag === 'naturalist' || tag === 'architect')
    && isContractObject(value['trigger']) && hasContractKeys(value['trigger'], ['type'])
    && value['trigger']['type'] === 'scripted' && typeof value['priority'] === 'boolean'
    && (value['presentation'] === undefined || value['presentation'] === 'notification'
      || value['presentation'] === 'modal')
    && (value['pauseGame'] === undefined || value['pauseGame'] === false);
}

function isOutpostDestination(value: unknown, planetId: string): boolean {
  return isContractObject(value) && hasContractKeys(value,
    ['id', 'displayName', 'transitYears', 'purpose', 'notice', 'requiredComponentIds'])
    && value['id'] === planetId && isNonEmptyText(value['displayName'])
    && isPopulationCount(value['transitYears']) && value['transitYears'] > 0
    && value['purpose'] === 'poc' && isNonEmptyText(value['notice'])
    && isContractArray(value['requiredComponentIds']) && value['requiredComponentIds'].length > 0
    && value['requiredComponentIds'].every(isContractId);
}

function isDeploymentPlatform(value: unknown): boolean {
  return value === 'surface_outpost' || value === 'orbital_station' || value === 'atmospheric_platform';
}

function isOuterDeployment(value: unknown): boolean {
  return value === 'orbital_station' || value === 'atmospheric_platform';
}

function isOuterWorld(planetId: unknown): boolean {
  return planetId === 'jupiter' || planetId === 'saturn' || planetId === 'uranus' || planetId === 'neptune'
    || isResearchMoon(planetId);
}

function isResearchMoon(planetId: unknown): boolean {
  return planetId === 'europa' || planetId === 'enceladus';
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
