import { hasContractKeys, isContractArray, isContractId, isContractObject,
  isContractPlanetId } from './colonization-contract-validation';
import type { SampleGeographyMap } from './colonization-geography.model';
import { isGeographyIdList } from './colonization-geography-properties.validation';
import type { GeographyReferenceContext, GeographyReferenceIdentity } from './colonization-recommendation.model';
import type { PlanetId } from './planet.model';

export function validateGeographyReferenceContext(value: unknown): asserts value is GeographyReferenceContext {
  if (!isContractObject(value) || !hasContractKeys(value, ['planetIds'],
    ['profiles', 'paths', 'projections', 'cloudSites', 'pointsOfInterest'])
    || !isGeographyIdList(value['planetIds']) || value['planetIds'].length === 0
    || !value['planetIds'].every(isContractPlanetId)) throw new Error('Invalid geography reference context');
  const planets = value['planetIds'];
  for (const key of ['profiles', 'paths', 'projections', 'cloudSites', 'pointsOfInterest']) {
    if (!Object.hasOwn(value, key)) continue;
    const table = value[key];
    if (!isContractArray(table)) throw new Error(`Invalid reference table: ${key}`);
    const seen = new Set<string>();
    for (const entry of table) {
      if (!isContractObject(entry) || !hasContractKeys(entry, ['id', 'planetId'], key === 'paths' ? ['profileIds'] : [])
        || !isContractId(entry['id']) || !isContractId(entry['planetId'])
        || !planets.includes(entry['planetId'])) throw new Error(`Invalid reference identity: ${key}`);
      if (Object.hasOwn(entry, 'profileIds') && !isGeographyIdList(entry['profileIds'])) {
        throw new Error('Invalid path profile applicability');
      }
      const identity = JSON.stringify([entry['planetId'], entry['id']]);
      if (seen.has(identity)) throw new Error(`Duplicate reference identity: ${key}`);
      seen.add(identity);
    }
  }
  // All table shapes verified before dereferencing cross-table applicability.
  const context = value as unknown as GeographyReferenceContext;
  for (const path of context.paths ?? []) {
    path.profileIds?.forEach(id => requireGeographyReference(context.profiles, id, path.planetId, 'profile'));
  }
}

export function requireGeographyReference(table: readonly GeographyReferenceIdentity[] | undefined,
  id: string, planetId: PlanetId, kind: string): void {
  if (!table) throw new Error(`Supplied ${kind} identities required`);
  if (!table.some(entry => entry.id === id && entry.planetId === planetId)) {
    throw new Error(`Unknown ${kind} identity: ${planetId}/${id}`);
  }
}

export function validateGeographyPropertyReferences(map: SampleGeographyMap,
  context: GeographyReferenceContext): void {
  for (const region of map.regions) {
    if (region.projections !== undefined && context.projections === undefined) {
      throw new Error('Supplied projection identities required');
    }
    region.projections?.forEach(projection => requireGeographyReference(context.projections,
      projection.projectionId, map.planetId, 'projection'));
    if (region.cloudSiteIds !== undefined && context.cloudSites === undefined) {
      throw new Error('Supplied cloud site identities required');
    }
    region.cloudSiteIds?.forEach(id => requireGeographyReference(context.cloudSites, id, map.planetId, 'cloud site'));
    if (region.pointOfInterestIds !== undefined && context.pointsOfInterest === undefined) {
      throw new Error('Supplied POI identities required');
    }
    region.pointOfInterestIds?.forEach(id => requireGeographyReference(context.pointsOfInterest,
      id, map.planetId, 'POI'));
  }
}