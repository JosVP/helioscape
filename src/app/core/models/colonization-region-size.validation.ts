import type { RegionNormalizationGroup, RegionNormalizationGroupId,
  RegionNormalizationMembership, RegionNormalizationRoster, RegionSizeRead,
  RegionSizeTuning } from './colonization-region-size.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject,
  isPositiveQuantity } from './colonization-contract-validation';

const identityKeys = ['mapId', 'planetId', 'regionId', 'groupId'];
const unavailableReasons = ['missing-geometry', 'incomplete-group', 'absent-authority',
  'invalid-geometry', 'invalid-area', 'unsupported-precision', 'invalid-tuning'];

export function isRegionSizeTuning(value: unknown): value is RegionSizeTuning {
  return isContractObject(value)
    && hasContractKeys(value, ['relationship', 'minimumMultiplier', 'maximumMultiplier'])
    && value['relationship'] === 'square-root'
    && isPositiveQuantity(value['minimumMultiplier']) && isPositiveQuantity(value['maximumMultiplier'])
    && value['minimumMultiplier'] <= value['maximumMultiplier'];
}

export function isRegionNormalizationGroupId(value: unknown): value is RegionNormalizationGroupId {
  return value === 'mars-surface-coastal' || value === 'venus-surface-coastal' || value === 'venus-underwater';
}

function coherentGroup(planetId: unknown, groupId: unknown): boolean {
  return (planetId === 'mars' && groupId === 'mars-surface-coastal')
    || (planetId === 'venus' && (groupId === 'venus-surface-coastal' || groupId === 'venus-underwater'));
}

function hasIdentity(value: Record<string, unknown>): boolean {
  return isContractId(value['mapId']) && isContractId(value['regionId'])
    && coherentGroup(value['planetId'], value['groupId']);
}

function isUniqueIdRoster(value: unknown): value is readonly string[] {
  return isContractArray(value) && value.length > 0 && value.every(isContractId)
    && new Set(value).size === value.length;
}

export function isRegionNormalizationMembership(value: unknown): value is RegionNormalizationMembership {
  return isContractObject(value) && hasContractKeys(value, identityKeys) && hasIdentity(value);
}

export function isRegionNormalizationGroup(value: unknown): value is RegionNormalizationGroup {
  return isContractObject(value) && hasContractKeys(value, ['id', 'mapId', 'planetId', 'regionIds'])
    && isContractId(value['mapId']) && coherentGroup(value['planetId'], value['id'])
    && isUniqueIdRoster(value['regionIds']);
}

export function isRegionNormalizationRoster(value: unknown): value is RegionNormalizationRoster {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['mapId', 'planetId', 'ordinaryRegionIds', 'groups', 'memberships'])
    || !isContractId(value['mapId']) || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus')
    || !isUniqueIdRoster(value['ordinaryRegionIds'])
    || !isContractArray(value['groups']) || value['groups'].length === 0
    || !value['groups'].every(isRegionNormalizationGroup)
    || !isContractArray(value['memberships'])
    || !value['memberships'].every(isRegionNormalizationMembership)) return false;
  const groups = value['groups'];
  const memberships = value['memberships'];
  const expected = value['ordinaryRegionIds'];
  const owners = new Map<string, RegionNormalizationGroupId>();
  if (new Set(groups.map(group => group.id)).size !== groups.length) return false;
  for (const group of groups) {
    if (group.mapId !== value['mapId'] || group.planetId !== value['planetId']) return false;
    for (const id of group.regionIds) {
      if (owners.has(id) || !expected.includes(id)) return false;
      owners.set(id, group.id);
    }
  }
  return owners.size === expected.length && memberships.length === expected.length
    && new Set(memberships.map(member => member.regionId)).size === expected.length
    && memberships.every(member => member.mapId === value['mapId'] && member.planetId === value['planetId']
      && owners.get(member.regionId) === member.groupId);
}

/** A spherical footprint or its median cannot exceed the whole unit sphere. */
export function isRegionSizeSteradians(value: unknown): value is number {
  return isPositiveQuantity(value) && value <= 4 * Math.PI;
}

export function isRegionSizeRead(value: unknown): value is RegionSizeRead {
  if (!isContractObject(value) || !hasContractKeys(value, [...identityKeys, 'status'],
    ['reason', 'steradians', 'medianSteradians', 'multiplier', 'category']) || !hasIdentity(value)) return false;
  if (value['status'] === 'unavailable') {
    return hasContractKeys(value, [...identityKeys, 'status', 'reason'])
      && typeof value['reason'] === 'string' && unavailableReasons.includes(value['reason']);
  }
  return value['status'] === 'ready'
    && hasContractKeys(value, [...identityKeys, 'status', 'steradians', 'medianSteradians', 'multiplier', 'category'])
    && isRegionSizeSteradians(value['steradians']) && isRegionSizeSteradians(value['medianSteradians'])
    && isPositiveQuantity(value['multiplier'])
    && (value['category'] === 'small' || value['category'] === 'medium' || value['category'] === 'large');
}