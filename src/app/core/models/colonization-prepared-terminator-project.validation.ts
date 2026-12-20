import type { PreparedTerminatorProject } from './colonization-prepared-terminator-project.model';
import { isTerminatorProjectDefinition } from './colonization-special-project.validation';
import { hasContractKeys, isContractArray, isContractId, isContractObject }
  from './colonization-contract-validation';

export function isPreparedTerminatorProject(value: unknown): value is PreparedTerminatorProject {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['purpose', 'notice', 'routeRegionIds', 'definition'], ['route']) || value['purpose'] !== 'poc'
    || !isContractId(value['notice']) || !isTerminatorProjectDefinition(value['definition'])
    || !isContractArray(value['routeRegionIds']) || value['routeRegionIds'].length === 0
    || !value['routeRegionIds'].every(isContractId)) return false;
  if (new Set(value['routeRegionIds']).size !== value['routeRegionIds'].length) return false;
  const route = value['route'];
  return route === undefined || isPreparedTerminatorRoute(route, value['routeRegionIds']);
}

function isPreparedTerminatorRoute(value: unknown, routeRegionIds: readonly string[]): boolean {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['purpose', 'notice', 'latitudeDegrees', 'segments']) || value['purpose'] !== 'poc'
    || !isContractId(value['notice']) || !isFiniteNumber(value['latitudeDegrees'])
    || value['latitudeDegrees'] < -90 || value['latitudeDegrees'] > 90
    || !isContractArray(value['segments']) || value['segments'].length < 1) return false;
  const segments = value['segments'];
  let previousLongitude = -180;
  const segmentRegions = new Set<string>();
  for (const segment of segments) {
    if (!isContractObject(segment) || !hasContractKeys(segment,
      ['startLongitudeDegrees', 'endLongitudeDegrees', 'regionId', 'structure', 'safePhaseIds'])
      || !isFiniteNumber(segment['startLongitudeDegrees'])
      || !isFiniteNumber(segment['endLongitudeDegrees'])
      || segment['startLongitudeDegrees'] !== previousLongitude
      || segment['endLongitudeDegrees'] <= segment['startLongitudeDegrees']
      || segment['endLongitudeDegrees'] > 180 || !isContractId(segment['regionId'])
      || segment['structure'] !== 'reclaimed_causeway' && segment['structure'] !== 'short_bridge'
      || !isContractArray(segment['safePhaseIds']) || segment['safePhaseIds'].length === 0
      || !segment['safePhaseIds'].every(isContractId)
      || new Set(segment['safePhaseIds']).size !== segment['safePhaseIds'].length) return false;
    previousLongitude = segment['endLongitudeDegrees'];
    segmentRegions.add(segment['regionId']);
  }
  return previousLongitude === 180 && segmentRegions.size === routeRegionIds.length
    && routeRegionIds.every(id => segmentRegions.has(id));
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
