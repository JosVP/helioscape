import { hasContractKeys, isContractArray, isContractId, isContractObject,
  isContractPlanetId } from './colonization-contract-validation';
import type { SampleGeographyMap } from './colonization-geography.model';
import { coverageGeometry } from './colonization-geography-coverage.validation';
import { validateRegionGeographyProperties } from './colonization-geography-properties.validation';
import type { GeographicCoverageDomain, RegionBoundary, UnassignedGeography } from './colonization-geometry.model';
import { isGeographicPosition } from './colonization-geometry-ring.validation';
import { geometryPieces, strictlyInsidePiece } from './colonization-geometry-sweep';
import { validateGeographicGeometry } from './colonization-geometry.validation';
import { validateRegionRecommendations } from './colonization-recommendation.validation';

function validateCoverage(value: unknown): asserts value is GeographicCoverageDomain {
  if (!isContractObject(value) || !hasContractKeys(value, ['type'], ['geometry', 'bounds'])) {
    throw new Error('Explicit coverage domain required');
  }
  if (value['type'] === 'geometry' && hasContractKeys(value, ['type', 'geometry'])) {
    validateGeographicGeometry(value['geometry']);
    return;
  }
  if (value['type'] !== 'bounds' || !hasContractKeys(value, ['type', 'bounds'])) {
    throw new Error('Invalid explicit coverage domain');
  }
  const bounds = value['bounds'];
  if (!isContractObject(bounds) || !hasContractKeys(bounds, ['west', 'east', 'south', 'north'])) {
    throw new Error('Invalid coverage bounds');
  }
  const west = bounds['west'], east = bounds['east'], south = bounds['south'], north = bounds['north'];
  if (typeof west !== 'number' || typeof east !== 'number'
    || typeof south !== 'number' || typeof north !== 'number'
    || !isGeographicPosition([west, south]) || !isGeographicPosition([east, north])
    || west >= east || south >= north || east - west > 180) {
    throw new Error('Coverage bounds require finite nonwrapping extent; split larger domains');
  }
  validateGeographicGeometry(coverageGeometry({ type: 'bounds', bounds: { west, east, south, north } }));
}

function validateBoundary(value: unknown): asserts value is RegionBoundary {
  if (!isContractObject(value) || !hasContractKeys(value, ['id', 'regionId', 'geometry', 'interiorAnchor'])
    || !isContractId(value['id']) || !isContractId(value['regionId'])
    || !isGeographicPosition(value['interiorAnchor'])) throw new Error('Invalid region boundary identity/anchor');
  validateGeographicGeometry(value['geometry']);
  const anchor = value['interiorAnchor'];
  if (!geometryPieces(value['geometry']).some(piece => strictlyInsidePiece(anchor, piece))) {
    throw new Error('Anchor must be strictly inside a piece, not a hole or boundary');
  }
}

function validateUnassigned(value: unknown): asserts value is UnassignedGeography {
  if (!isContractObject(value) || !hasContractKeys(value, ['id', 'foundable', 'reason', 'geometry'])
    || !isContractId(value['id']) || value['foundable'] !== false || !isContractId(value['reason'])) {
    throw new Error('Unassigned geometry must be explicit and non-foundable with a reason');
  }
  validateGeographicGeometry(value['geometry']);
}

export function validateSampleGeographyShape(value: unknown): asserts value is SampleGeographyMap {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'planetId', 'purpose', 'description', 'coordinateSystem', 'dateline', 'poles',
      'coverage', 'regions', 'boundaries', 'unassigned'], ['recommendations'])
    || !isContractId(value['id']) || !isContractPlanetId(value['planetId'])
    || value['purpose'] !== 'sample' || !isContractId(value['description'])
    || value['coordinateSystem'] !== 'planar-equirectangular-degrees'
    || value['dateline'] !== 'split' || value['poles'] !== 'explicit-planar-edges'
    || !isContractArray(value['regions']) || value['regions'].length === 0
    || !isContractArray(value['boundaries']) || !isContractArray(value['unassigned'])) {
    throw new Error('Invalid sample geography contract or unsupported coordinate convention');
  }
  validateCoverage(value['coverage']);
  value['regions'].forEach(validateRegionGeographyProperties);
  value['boundaries'].forEach(validateBoundary);
  value['unassigned'].forEach(validateUnassigned);
  if (Object.hasOwn(value, 'recommendations')) validateRegionRecommendations(value['recommendations']);
}