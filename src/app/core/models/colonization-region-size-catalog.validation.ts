import { hasContractKeys, isContractObject } from './colonization-contract-validation';
import { parseSampleGeographyMap } from './colonization-geography.validation';
import { validateGeographyReferenceContext } from './colonization-geography-references.validation';
import type { PreparedRegionSizeSnapshot } from './colonization-region-size-catalog.model';
import { isRegionNormalizationRoster } from './colonization-region-size.validation';

/** Required complete authored roster is independent of loaded geometry coverage.
 * Sample parser still requires exactly one valid boundary per loaded map region.
 * Expected roster members missing from that valid partial map remain unavailable
 * in the catalog; duplicate/foreign/invalid boundaries or metadata fail the load.
 */
export function parsePreparedRegionSizeSnapshot(value: unknown): PreparedRegionSizeSnapshot {
  const keys = ['purpose', 'mapId', 'planetId', 'roster'];
  if (!isContractObject(value) || !hasContractKeys(value, keys, ['map', 'references'])) {
    throw new TypeError('Invalid prepared region size snapshot');
  }
  const purpose = value['purpose'];
  if ((purpose !== 'sample' && purpose !== 'real-map-unavailable')
    || !hasContractKeys(value, purpose === 'sample' ? [...keys, 'map', 'references'] : keys)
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