import { hasContractKeys, isContractArray, isContractId, isContractObject,
  isContractPlanetId } from './colonization-contract-validation';
import type { AuthoredRegionCharacteristics, RegionGeographyCategory,
  RegionGeographyProperties } from './colonization-geography.model';

export function isGeographyCategory(value: unknown): value is RegionGeographyCategory {
  return value === 'surface' || value === 'coastal' || value === 'shallow_water' || value === 'deep_water';
}

export function isGeographyIdList(value: unknown): value is readonly string[] {
  return isContractArray(value) && value.every(isContractId) && new Set(value).size === value.length;
}

function isCharacteristics(value: unknown): value is AuthoredRegionCharacteristics {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['mineralsStars', 'fertilityStars', 'habitabilityStars', 'biome'], ['coastline'])) return false;
  return ['mineralsStars', 'fertilityStars', 'habitabilityStars'].every(key => {
    const stars = value[key];
    return typeof stars === 'number' && Number.isSafeInteger(stars) && stars >= 0 && stars <= 5;
  }) && isContractId(value['biome'])
    && (!Object.hasOwn(value, 'coastline') || isContractId(value['coastline']));
}

function isCategoryCharacteristics(category: RegionGeographyCategory,
  value: unknown): value is AuthoredRegionCharacteristics {
  return isCharacteristics(value) && (!(category === 'shallow_water' || category === 'deep_water')
    || value.mineralsStars === 0);
}

export function validateRegionGeographyProperties(value: unknown): asserts value is RegionGeographyProperties {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'planetId', 'name', 'subtitle', 'category', 'neighborRegionIds'],
    ['current', 'projections', 'cloudSiteIds', 'pointOfInterestIds'])
    || !isContractId(value['id']) || !isContractPlanetId(value['planetId'])
    || !isContractId(value['name']) || !isContractId(value['subtitle'])
    || !isGeographyCategory(value['category']) || !isGeographyIdList(value['neighborRegionIds'])) {
    throw new Error('Invalid region geography properties');
  }
  if (Object.hasOwn(value, 'current') && !isCategoryCharacteristics(value['category'], value['current'])) {
    throw new Error('Invalid current geography characteristics');
  }
  let minerals: number | undefined;
  const compareMinerals = (category: RegionGeographyCategory, traits: AuthoredRegionCharacteristics): void => {
    if (category === 'shallow_water' || category === 'deep_water') return;
    if (minerals !== undefined && traits.mineralsStars !== minerals) {
      throw new Error('Surface/coastal geography minerals must remain fixed');
    }
    minerals = traits.mineralsStars;
  };
  if (isCharacteristics(value['current'])) compareMinerals(value['category'], value['current']);
  for (const key of ['cloudSiteIds', 'pointOfInterestIds']) {
    if (Object.hasOwn(value, key) && !isGeographyIdList(value[key])) throw new Error(`Invalid ${key}`);
  }
  if (Object.hasOwn(value, 'projections')) {
    const projections = value['projections'];
    if (!isContractArray(projections)) throw new Error('Invalid geography projections');
    const ids = new Set<string>();
    for (const projection of projections) {
      if (!isContractObject(projection)
        || !hasContractKeys(projection, ['projectionId', 'category', 'characteristics'])
        || !isContractId(projection['projectionId']) || ids.has(projection['projectionId'])
        || !isGeographyCategory(projection['category'])
        || !isCategoryCharacteristics(projection['category'], projection['characteristics'])) {
        throw new Error('Invalid or duplicate geography projection');
      }
      ids.add(projection['projectionId']);
      compareMinerals(projection['category'], projection['characteristics']);
    }
  }
}