import type { TerminatorConstructionProject } from './colonization-terminator-construction.model';
import type { TerminatorProjectDefinition } from './colonization-special-project.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';
import { isTerminatorProjectDefinition } from './colonization-special-project.validation';

export function isTerminatorConstructionProject(value: unknown,
  definition?: unknown): value is TerminatorConstructionProject {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'id', 'cityId', 'name',
    'routeId', 'startedYear', 'requiredComponentIds', 'completedComponentIds', 'completedYear'])) return false;
  const requiredComponentIds = value['requiredComponentIds'];
  const completedComponentIds = value['completedComponentIds'];
  if ((value['kind'] !== 'terminator_commission' && value['kind'] !== 'terminator_expansion')
    || !isContractId(value['id']) || !isContractId(value['cityId']) || !isNonEmptyText(value['name'])
    || !isContractId(value['routeId']) || !isSafeYear(value['startedYear'])
    || !isComponentIds(requiredComponentIds) || !isComponentIds(completedComponentIds, true)
    || completedComponentIds.some(id => !requiredComponentIds.includes(id))) return false;
  const completedYear = value['completedYear'];
  const complete = completedComponentIds.length === requiredComponentIds.length;
  if (complete ? !isSafeYear(completedYear) || completedYear < value['startedYear']
    : completedYear !== null) return false;
  if (definition === undefined) return true;
  if (!isTerminatorProjectDefinition(definition) || definition.routeId !== value['routeId']) return false;
  const expected = value['kind'] === 'terminator_commission'
    ? definition.basePackages.map(item => item.componentId) : [definition.expansionComponentId];
  return sameIds(requiredComponentIds, expected);
}

function isComponentIds(value: unknown, allowEmpty = false): value is readonly string[] {
  return isContractArray(value) && (allowEmpty || value.length > 0) && value.every(isContractId)
    && new Set(value).size === value.length;
}

function isSafeYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
