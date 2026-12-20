import type { ColonizationPlanetDefinition } from './colonization.model';
import type { PocGeographyMap, PocOceanGrowthPoint } from './colonization-geography.model';
import type { GeographicPosition, RegionBoundary } from './colonization-geometry.model';
import type { ReachRegionIdentity, RegionReachGraph } from './colonization-reach.model';
import { validateGeographicGeometry } from './colonization-geometry.validation';
import { validateGeographyTopology } from './colonization-geography-topology.validation';
import { validateRegionReachGraph } from '../systems/colonization/colonization-reach-graph';
import { validateRegionRecommendations } from './colonization-recommendation.validation';
import { parsePocVenusVisuals } from './colonization-poc-venus-visual.validation';
import { parsePocVenusLandingSites } from './colonization-poc-venus-landing.validation';
import { parsePocOceanTraits } from './colonization-poc-ocean-traits.validation';

export function parsePocGeographyMap(value: unknown,
  definition: ColonizationPlanetDefinition): PocGeographyMap {
  if (!isRecord(value) || value['purpose'] !== 'poc' ||
      value['planetId'] !== definition.planetId || typeof value['id'] !== 'string' ||
      value['id'].trim().length === 0 ||
      typeof value['notice'] !== 'string' || value['notice'].trim().length === 0 ||
      typeof value['underwaterBiome'] !== 'string' || value['underwaterBiome'].trim().length === 0 ||
      !isUnknownArray(value['regions']) || !isUnknownArray(value['boundaries'])) {
    throw new TypeError('Invalid provisional colonization map identity or structure');
  }
  const regions = value['regions'].map(region => parseReachRegion(region, definition.planetId));
  const oceanHeightBands = parseOceanHeightBands(value['oceanHeightBands'], definition);
  const oceanGrowthPoints = parseOceanGrowthPoints(value['oceanGrowthPoints']);
  const boundaries: RegionBoundary[] = [];
  for (const boundary of value['boundaries']) boundaries.push(parseBoundary(boundary));
  const recommendations = value['recommendations'];
  if (recommendations !== undefined) validateRegionRecommendations(recommendations);
  const venusVisuals = value['venusVisuals'];
  if (venusVisuals !== undefined && definition.planetId !== 'venus') {
    throw new Error('Provisional Venus visuals require Venus');
  }
  const landingSites = value['venusLandingSites'];
  if (landingSites !== undefined && definition.planetId !== 'venus') {
    throw new Error('Provisional Venus landing sites require Venus');
  }
  const map: PocGeographyMap = {
    id: value['id'],
    planetId: definition.planetId,
    purpose: 'poc',
    notice: value['notice'],
    underwaterBiome: value['underwaterBiome'],
    oceanTraitAlternatives: parsePocOceanTraits(value['oceanTraitAlternatives'], definition),
    oceanHeightBands,
    oceanGrowthPoints,
    regions,
    boundaries,
    ...(recommendations !== undefined ? { recommendations } : {}),
    ...(venusVisuals !== undefined ? { venusVisuals: parsePocVenusVisuals(venusVisuals) } : {}),
    ...(landingSites !== undefined ? { venusLandingSites: parsePocVenusLandingSites(landingSites,
      new Set(definition.regions.map(region => region.id))) } : {}),
  };
  validatePocGeographyStructure(map, definition);
  return map;
}

export function validatePocGeographyStructure(
  map: Pick<PocGeographyMap, 'id' | 'planetId' | 'regions' | 'boundaries' | 'recommendations'>,
  definition: ColonizationPlanetDefinition,
): void {
  const expectedIds = new Set(definition.regions.map(region => region.id));
  const actualIds = new Set<string>();
  for (const region of map.regions) {
    if (!region.id || actualIds.has(region.id) || region.planetId !== map.planetId ||
        !Array.isArray(region.neighborRegionIds) ||
        region.neighborRegionIds.some(id => typeof id !== 'string')) {
      throw new TypeError('Invalid provisional colonization region graph');
    }
    actualIds.add(region.id);
  }
  if (actualIds.size !== expectedIds.size ||
      [...expectedIds].some(id => !actualIds.has(id))) {
    throw new Error('Provisional map region IDs must match active colonization regions');
  }
  const boundaryIds = new Set<string>();
  const boundaryRegionIds = new Set<string>();
  for (const boundary of map.boundaries) {
    validateBoundary(boundary, expectedIds, boundaryIds, boundaryRegionIds);
  }
  if (boundaryRegionIds.size !== expectedIds.size) {
    throw new Error('Every provisional region requires exactly one boundary');
  }
  for (const recommendation of map.recommendations ?? []) {
    if (recommendation.mapId !== map.id || recommendation.planetId !== map.planetId ||
        !boundaryRegionIds.has(recommendation.regionId) ||
        recommendation.profileId !== undefined || recommendation.pathId !== undefined) {
      throw new Error('Invalid provisional recommendation identity or applicability');
    }
  }
  const graph: RegionReachGraph = { planetId: map.planetId, regions: map.regions };
  validateRegionReachGraph(graph);
  validateGeographyTopology(map);
}

function parseOceanGrowthPoints(value: unknown): readonly PocOceanGrowthPoint[] {
  if (!isUnknownArray(value) || value.length !== 10) {
    throw new TypeError('Provisional oceans require ten growth points');
  }
  const points = value.map(point => {
    if (!isRecord(point)) throw new TypeError('Invalid provisional ocean growth point');
    const longitude = point['longitude'], latitude = point['latitude'];
    const startProgress = point['startProgress'], growthDegreesPerProgress = point['growthDegreesPerProgress'];
    if (typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || typeof startProgress !== 'number' || !Number.isFinite(startProgress)
      || startProgress < 0 || startProgress >= 1
      || typeof growthDegreesPerProgress !== 'number' || !Number.isFinite(growthDegreesPerProgress)
      || growthDegreesPerProgress <= 0) {
      throw new RangeError('Invalid provisional ocean growth point');
    }
    return { longitude, latitude, startProgress, growthDegreesPerProgress };
  });
  if (new Set(points.map(point => `${point.longitude}:${point.latitude}`)).size !== points.length
    || !points.some(point => (1 - point.startProgress) * point.growthDegreesPerProgress >= 180)) {
    throw new Error('Provisional ocean growth points must be distinct and cover the globe continuously');
  }
  return points;
}

function parseOceanHeightBands(value: unknown,
  definition: ColonizationPlanetDefinition): Readonly<Record<string, number>> {
  if (!isRecord(value)) throw new TypeError('Provisional ocean height bands are required');
  const ids = definition.regions.map(region => region.id);
  if (Object.keys(value).length !== ids.length) {
    throw new Error('Every provisional region requires exactly one ocean height band');
  }
  const bands: Record<string, number> = {};
  for (const id of ids) {
    const height = value[id];
    if (typeof height !== 'number' || !Number.isSafeInteger(height) || height < 0 || height > 10) {
      throw new RangeError(`Invalid provisional ocean height band for "${id}"`);
    }
    bands[id] = height;
  }
  return bands;
}

function parseReachRegion(value: unknown,
  planetId: ColonizationPlanetDefinition['planetId']): ReachRegionIdentity {
  if (!isRecord(value) || typeof value['id'] !== 'string' || !value['id'] ||
      value['planetId'] !== planetId || !isUnknownArray(value['neighborRegionIds'])) {
    throw new TypeError('Invalid provisional colonization region graph');
  }
  const neighborRegionIds: string[] = [];
  for (const id of value['neighborRegionIds']) {
    if (typeof id !== 'string') throw new TypeError('Invalid provisional colonization edge');
    neighborRegionIds.push(id);
  }
  return { id: value['id'], planetId, neighborRegionIds };
}

function parseBoundary(value: unknown): RegionBoundary {
  if (!isRecord(value) || typeof value['id'] !== 'string' ||
      typeof value['regionId'] !== 'string') {
    throw new TypeError('Invalid provisional colonization boundary identity');
  }
  validateGeographicGeometry(value['geometry']);
  validatePosition(value['interiorAnchor']);
  return { id: value['id'], regionId: value['regionId'], geometry: value['geometry'],
    interiorAnchor: value['interiorAnchor'] };
}

function validateBoundary(boundary: RegionBoundary,
  regionIds: ReadonlySet<string>, boundaryIds: Set<string>, boundaryRegionIds: Set<string>): void {
  if (!boundary.id || boundaryIds.has(boundary.id) || !regionIds.has(boundary.regionId) ||
      boundaryRegionIds.has(boundary.regionId)) {
    throw new Error('Invalid provisional colonization boundary identity');
  }
  boundaryIds.add(boundary.id);
  boundaryRegionIds.add(boundary.regionId);
}

function validatePosition(value: unknown): asserts value is GeographicPosition {
  if (!isUnknownArray(value)) {
    throw new TypeError('Provisional boundary anchor must be a longitude/latitude pair');
  }
  const position = value;
  if (position.length !== 2 || typeof position[0] !== 'number' ||
      typeof position[1] !== 'number' ||
      !Number.isFinite(position[0]) || !Number.isFinite(position[1]) ||
      position[0] < -180 || position[0] > 180 || position[1] < -90 || position[1] > 90) {
    throw new RangeError('Provisional boundary anchor is outside longitude/latitude bounds');
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUnknownArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}
