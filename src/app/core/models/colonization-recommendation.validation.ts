import { hasContractKeys, isContractArray, isContractId, isContractObject,
  isContractPlanetId } from './colonization-contract-validation';
import type { SampleGeographyMap } from './colonization-geography.model';
import { requireGeographyReference } from './colonization-geography-references.validation';
import type { GeographyReferenceContext, RegionRecommendation } from './colonization-recommendation.model';

export function validateRegionRecommendations(value: unknown): asserts value is readonly RegionRecommendation[] {
  if (!isContractArray(value)) throw new Error('Recommendations must be an authored list');
  const orders = new Set<number>(), identities = new Set<string>();
  for (const entry of value) {
    if (!isContractObject(entry) || !hasContractKeys(entry,
      ['mapId', 'planetId', 'regionId', 'reason', 'order'], ['profileId', 'pathId'])
      || !isContractId(entry['mapId']) || !isContractPlanetId(entry['planetId'])
      || !isContractId(entry['regionId']) || !isContractId(entry['reason'])
      || typeof entry['order'] !== 'number' || !Number.isSafeInteger(entry['order']) || entry['order'] < 0
      || orders.has(entry['order'])
      || (Object.hasOwn(entry, 'profileId') && !isContractId(entry['profileId']))
      || (Object.hasOwn(entry, 'pathId') && !isContractId(entry['pathId']))) {
      throw new Error('Invalid recommendation copy, identity or unique order');
    }
    const identity = JSON.stringify([entry['mapId'], entry['planetId'], entry['regionId'],
      entry['profileId'], entry['pathId']]);
    if (identities.has(identity)) throw new Error('Duplicate recommendation applicability');
    orders.add(entry['order']);
    identities.add(identity);
  }
}

export function validateRecommendationReferences(map: SampleGeographyMap,
  context: GeographyReferenceContext): void {
  for (const recommendation of map.recommendations ?? []) {
    if (recommendation.mapId !== map.id || recommendation.planetId !== map.planetId
      || !map.regions.some(region => region.id === recommendation.regionId)
      || !map.boundaries.some(boundary => boundary.regionId === recommendation.regionId)) {
      throw new Error('Recommendation must reference full authored map/planet/region identity');
    }
    if (recommendation.profileId !== undefined) requireGeographyReference(context.profiles,
      recommendation.profileId, map.planetId, 'profile');
    if (recommendation.pathId !== undefined) requireGeographyReference(context.paths,
      recommendation.pathId, map.planetId, 'path');
    if (recommendation.pathId !== undefined && recommendation.profileId !== undefined) {
      const path = context.paths?.find(entry => entry.id === recommendation.pathId && entry.planetId === map.planetId);
      if (!path?.profileIds?.includes(recommendation.profileId)) {
        throw new Error('Supplied path/profile applicability required for recommendation');
      }
    }
  }
}