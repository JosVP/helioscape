import type { ColonizationPlanetDefinition } from './colonization.model';
import type { GeographicPosition } from './colonization-geometry.model';
import type {
  MockGeographyManifest, MockGeographyMap, MockGeographyProjection, MockGeographyRegion,
  MockSurfaceState,
} from './colonization-mock-geography.model';
import type { PhasePathVariant } from './terraforming-common.model';
import type { TerraformingPlanetData } from './terraforming.model';
import { validatePocGeographyStructure } from './colonization-poc-geography.validation';
import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';
import { isRegionNormalizationGroupId } from './colonization-region-size.validation';
import { validateGeographicGeometry } from './colonization-geometry.validation';

export function isMockGeographyManifest(value: unknown,
  planetId: 'mars' | 'venus'): value is MockGeographyManifest {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'planetId', 'purpose', 'notice', 'coordinateSystem', 'files'])
    || !isContractId(value['id']) || value['planetId'] !== planetId || value['purpose'] !== 'mock'
    || typeof value['notice'] !== 'string' || value['notice'].trim().length === 0
    || value['coordinateSystem'] !== 'planar-equirectangular-degrees'
    || !isContractArray(value['files']) || value['files'].length === 0
    || !value['files'].every(path => isMockRegionPath(path, planetId))) return false;
  return new Set(value['files']).size === value['files'].length;
}

export function parseMockGeographyMap(manifest: unknown, groups: readonly unknown[],
  definition: ColonizationPlanetDefinition, phases: TerraformingPlanetData): MockGeographyMap {
  if (!isMockGeographyManifest(manifest, definition.planetId)
    || groups.length !== manifest.files.length) {
    throw new TypeError(`Invalid ${definition.planetId} mock geography manifest`);
  }
  const regions = groups.flatMap((group, index) => {
    const path = manifest.files[index];
    if (!isContractArray(group) || group.length === 0) {
      throw new TypeError(`Invalid mock geography region group in "${path}"`);
    }
    return group.map(region => parseMockGeographyRegion(region, definition.planetId, phases, path));
  });
  const regionIds = new Set(regions.map(region => region.id));
  if (regionIds.size !== regions.length || regions.length !== definition.regions.length
    || definition.regions.some(region => !regionIds.has(region.id))) {
    throw new Error('Mock geography region IDs must match the colonization roster');
  }
  validatePocGeographyStructure({
    id: manifest.id,
    planetId: manifest.planetId,
    regions: regions.map(region => ({
      id: region.id, planetId: manifest.planetId, neighborRegionIds: region.neighborRegionIds,
    })),
    boundaries: regions.map(region => ({
      id: region.id, regionId: region.id, interiorAnchor: region.interiorAnchor, geometry: region.geometry,
    })),
  }, definition);
  return { ...manifest, regions: Object.freeze(regions) };
}

function isMockRegionPath(value: unknown, planetId: string): value is string {
  return typeof value === 'string'
    && new RegExp(`^/data/ai/colonization/mock-geography/${planetId}/[a-z0-9]+(?:-[a-z0-9]+)*\\.json$`)
      .test(value);
}

function parseMockGeographyRegion(value: unknown, planetId: string,
  phases: TerraformingPlanetData, path: string): MockGeographyRegion {
  const required = ['id', 'name', 'neighborRegionIds', 'normalizationGroupId', 'projections',
    'interiorAnchor', 'geometry'];
  if (!isContractObject(value) || !hasContractKeys(value, required) || !isContractId(value['id'])
    || typeof value['name'] !== 'string' || value['name'].trim().length === 0
    || !isContractArray(value['neighborRegionIds']) || !value['neighborRegionIds'].every(isContractId)
    || !isRegionNormalizationGroupId(value['normalizationGroupId'])
    || !groupMatchesPlanet(value['normalizationGroupId'], planetId)
    || !isContractArray(value['projections']) || value['projections'].length === 0) {
    throw new TypeError(`Invalid mock geography region in "${path}"`);
  }
  const interiorAnchor = parsePosition(value['interiorAnchor']);
  validateGeographicGeometry(value['geometry']);
  const projections = value['projections'].map(projection => parseProjection(projection, phases, path));
  const projectionKeys = new Set(projections.map(projection =>
    `${projection.phaseId}:${projection.pathVariant ?? 'common'}:${[...(projection.requiredChoiceIds ?? [])].sort().join(',')}`));
  const projectionPhases = new Set(projections.map(projection => projection.phaseId));
  if (projectionKeys.size !== projections.length
    || phases.phases.some(phase => !projectionPhases.has(phase.id))) {
    throw new Error(`Mock geography region has missing or duplicate phase projections in "${path}"`);
  }
  return { id: value['id'], name: value['name'], neighborRegionIds: value['neighborRegionIds'].filter(isContractId),
    normalizationGroupId: value['normalizationGroupId'], projections, interiorAnchor,
    geometry: value['geometry'] };
}

function parseProjection(value: unknown, phases: TerraformingPlanetData, path: string): MockGeographyProjection {
  const required = ['phaseId', 'mineralsStars', 'fertilityStars', 'habitabilityStars',
    'biome', 'surfaceState', 'flags'];
  if (!isContractObject(value)
    || !hasContractKeys(value, required, ['pathVariant', 'requiredChoiceIds'])) {
    throw new TypeError(`Invalid mock geography projection in "${path}"`);
  }
  const phaseId = value['phaseId'];
  const pathVariant = value['pathVariant'];
  const mineralsStars = value['mineralsStars'];
  const fertilityStars = value['fertilityStars'];
  const habitabilityStars = value['habitabilityStars'];
  const biome = value['biome'];
  const surfaceState = value['surfaceState'];
  const rawFlags = value['flags'];
  const rawChoiceIds = value['requiredChoiceIds'];
  const phase = phases.phases.find(item => item.id === phaseId);
  if (!isContractId(phaseId) || !phase || !isOptionalPathVariant(pathVariant)
    || phase.pathVariant !== pathVariant
    || !isMockStarValue(mineralsStars) || !isMockStarValue(fertilityStars)
    || !isMockStarValue(habitabilityStars)
    || typeof biome !== 'string' || biome.trim().length === 0
    || !isMockSurfaceState(surfaceState)
    || !isContractArray(rawFlags) || !rawFlags.every(isContractId)
    || (rawChoiceIds !== undefined
      && (!isContractArray(rawChoiceIds) || !rawChoiceIds.every(isContractId)))) {
    throw new TypeError(`Invalid mock geography projection in "${path}"`);
  }
  const requiredChoiceIds = rawChoiceIds?.filter(isContractId);
  const flags = rawFlags.filter(isContractId);
  return {
    phaseId,
    ...(isPhasePathVariant(pathVariant) ? { pathVariant } : {}),
    ...(requiredChoiceIds ? { requiredChoiceIds } : {}),
    mineralsStars,
    fertilityStars,
    habitabilityStars,
    biome,
    surfaceState,
    flags,
  };
}

function parsePosition(value: unknown): GeographicPosition {
  if (!isContractArray(value) || value.length !== 2
    || typeof value[0] !== 'number' || !Number.isFinite(value[0]) || value[0] < -180 || value[0] > 180
    || typeof value[1] !== 'number' || !Number.isFinite(value[1]) || value[1] < -90 || value[1] > 90) {
    throw new RangeError('Mock geography anchor outside longitude/latitude bounds');
  }
  return [value[0], value[1]];
}

function groupMatchesPlanet(groupId: string, planetId: string): boolean {
  return (planetId === 'mars' && groupId === 'mars-surface-coastal')
    || (planetId === 'venus' && (groupId === 'venus-surface-coastal' || groupId === 'venus-underwater'));
}

function isMockSurfaceState(value: unknown): value is MockSurfaceState {
  return value === 'land' || value === 'future_coast' || value === 'coastal' || value === 'submerged';
}

function isMockStarValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 5;
}

function isOptionalPathVariant(value: unknown): value is PhasePathVariant | undefined {
  return value === undefined || isPhasePathVariant(value);
}

function isPhasePathVariant(value: unknown): value is PhasePathVariant {
  return value === 'default' || value === 'wild_venus' || value === 'europa_impact';
}
