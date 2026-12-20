import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';
import { validateGeographicGeometry } from './colonization-geometry.validation';
import { parseSampleGeographyMap } from './colonization-geography.validation';
import { validateGeographyReferenceContext } from './colonization-geography-references.validation';
import type { PreparedRegionSizeSnapshot } from './colonization-region-size-catalog.model';
import { isRegionNormalizationRoster } from './colonization-region-size.validation';

/** Required complete roster is independent of loaded geometry coverage.
 * Samples can be partial and leave an affected group unavailable; mock snapshots
 * require exact complete geometry coverage. Invalid geometry or metadata fails load.
 */
export function parsePreparedRegionSizeSnapshot(value: unknown): PreparedRegionSizeSnapshot {
  const keys = ['purpose', 'mapId', 'planetId', 'roster'];
  if (!isContractObject(value) || !hasContractKeys(value, keys, ['map', 'references', 'regions'])) {
    throw new TypeError('Invalid prepared region size snapshot');
  }
  const purpose = value['purpose'];
  const optionalKeys = purpose === 'sample' ? ['map', 'references']
    : purpose === 'mock' ? ['regions'] : [];
  if ((purpose !== 'sample' && purpose !== 'mock' && purpose !== 'real-map-unavailable')
    || !hasContractKeys(value, [...keys, ...optionalKeys])
    || !isRegionNormalizationRoster(value['roster'])) {
    throw new TypeError('Invalid prepared region size snapshot or complete roster');
  }
  const roster = value['roster'];
  if (value['mapId'] !== roster.mapId || value['planetId'] !== roster.planetId) {
    throw new TypeError('Snapshot and roster identity mismatch');
  }
  if (purpose === 'real-map-unavailable') {
    return { purpose, mapId: roster.mapId, planetId: roster.planetId, roster };
  }
  if (purpose === 'mock') {
    const rawRegions = value['regions'];
    if (!isContractArray(rawRegions) || rawRegions.length !== roster.ordinaryRegionIds.length) {
      throw new TypeError('Mock geometry must cover the complete ordinary region roster');
    }
    const regionIds = new Set<string>();
    const regions = rawRegions.map(region => {
      if (!isContractObject(region) || !hasContractKeys(region, ['id', 'geometry'])
        || !isContractId(region['id']) || !roster.ordinaryRegionIds.includes(region['id'])
        || regionIds.has(region['id'])) {
        throw new TypeError('Invalid or duplicate mock region geometry');
      }
      validateGeographicGeometry(region['geometry']);
      regionIds.add(region['id']);
      return { id: region['id'], geometry: region['geometry'] };
    });
    if (regionIds.size !== roster.ordinaryRegionIds.length) {
      throw new TypeError('Mock geometry must match the complete ordinary region roster');
    }
    return { purpose, mapId: roster.mapId, planetId: roster.planetId, regions, roster };
  }
  const references = value['references'];
  validateGeographyReferenceContext(references);
  const { map } = parseSampleGeographyMap(value['map'], references);
  if (map.id !== roster.mapId || map.planetId !== roster.planetId
    || map.regions.some(region => !roster.ordinaryRegionIds.includes(region.id))) {
    throw new TypeError('Map and complete ordinary roster identity mismatch');
  }
  // Membership is explicit stable metadata. Never infer/reassign it from a
  // changing current/forecast category, characteristic, eligibility or resident.
  return { purpose, mapId: roster.mapId, planetId: roster.planetId, map, references, roster };
}