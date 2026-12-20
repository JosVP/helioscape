import type { ResearchOutpostConstructionProject } from './colonization-outpost-construction.model';
import type { PreparedResearchOutpostSite } from './colonization-prepared-outpost.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';
import { isResearchOutpostPlanetId } from './colonization-outpost-world';

export function isResearchOutpostConstructionProject(value: unknown,
  site?: PreparedResearchOutpostSite): value is ResearchOutpostConstructionProject {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'id', 'outpostId', 'siteId', 'name',
    'planetId', 'startedYear', 'requiredComponentId', 'completedComponentIds', 'completedYear'])
    || value['kind'] !== 'outpost_construction' || !isContractId(value['id'])
    || !isContractId(value['outpostId']) || value['outpostId'] === value['id']
    || !isContractId(value['siteId']) || !isNonEmptyText(value['name'])
    || typeof value['planetId'] !== 'string' || !isResearchOutpostPlanetId(value['planetId'])
    || !isSafeYear(value['startedYear']) || !isContractId(value['requiredComponentId'])
    || !isCompletedComponents(value['completedComponentIds'], value['requiredComponentId'])) return false;
  const completedYear = value['completedYear'];
  const complete = value['completedComponentIds'].length === 1;
  if (complete ? !isSafeYear(completedYear) || completedYear < value['startedYear']
    : completedYear !== null) return false;
  return site === undefined || site.definition.id === value['siteId']
    && site.definition.planetId === value['planetId']
    && site.componentId === value['requiredComponentId'];
}

function isCompletedComponents(value: unknown, requiredComponentId: string): value is readonly string[] {
  return isContractArray(value) && value.length <= 1
    && value.every(componentId => componentId === requiredComponentId);
}

function isSafeYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
