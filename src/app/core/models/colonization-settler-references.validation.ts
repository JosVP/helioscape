import type { ColonizationContractDefinitions } from './colonization-contract-definitions.model';
import type { ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationState } from './colonization.model';
import type { EarthSettlerTransit } from './earth-settler-transit.model';
import type { FundedSettlerAllocation } from './colonization-settler-pool.model';
import type { PreparedSettlerTarget } from './colonization-settler.model';
import { getSettlerTargetIdentity, isPreparedSettlerTarget } from './colonization-settler.validation';
import { isSettlementFocusPermitted } from './colonization-focus.validation';

interface SettlerReferenceCatalog {
  readonly planets: readonly ColonizationPlanetDefinition[];
  readonly contracts: ColonizationContractDefinitions;
}

export function hasValidSettlerTransportReferences(
  state: ColonizationState,
  catalog: SettlerReferenceCatalog,
): boolean {
  const definitions = new Map(catalog.planets.map(definition => [definition.planetId, definition]));
  const focuses = new Map(catalog.contracts.focuses.map(focus => [focus.id, focus]));
  const cloudSites = new Map(catalog.contracts.cloudSites
    .map(site => [site.definition.id, site.definition]));
  const allocationIds = new Set<string>();
  const allocationTargets = new Set<string>();

  for (const allocation of state.earthSettlerPool.allocations) {
    if (!isUniqueAllocation(allocation, allocationIds, allocationTargets) ||
        !hasCurrentTargetReference(allocation.target, state, definitions, focuses, cloudSites)) return false;
  }
  const flightIds = new Set<string>();
  const linkedAllocationIds = new Set<string>();
  for (const planetId of ['mars', 'venus'] as const) {
    for (const transit of state[planetId].earthSettlerTransits) {
      if (!hasTransitOwner(transit, planetId) || flightIds.has(transit.id) ||
          allocationIds.has(transit.allocationId) || linkedAllocationIds.has(transit.allocationId) ||
          !hasCurrentTargetReference(transit.target, state, definitions, focuses, cloudSites)) return false;
      flightIds.add(transit.id);
      linkedAllocationIds.add(transit.allocationId);
    }
  }
  return true;
}

function isUniqueAllocation(
  allocation: FundedSettlerAllocation,
  ids: Set<string>,
  targets: Set<string>,
): boolean {
  const identity = getSettlerTargetIdentity(allocation.target);
  if (ids.has(allocation.id) || targets.has(identity)) return false;
  ids.add(allocation.id);
  targets.add(identity);
  return true;
}

function hasCurrentTargetReference(
  target: PreparedSettlerTarget,
  state: ColonizationState,
  definitions: ReadonlyMap<ColonizationPlanetId, ColonizationPlanetDefinition>,
  focuses: ReadonlyMap<string, ColonizationContractDefinitions['focuses'][number]>,
  cloudSites: ReadonlyMap<string, ColonizationContractDefinitions['cloudSites'][number]['definition']>,
): boolean {
  if (!isPreparedSettlerTarget(target)) return false;
  const planet = state[target.planetId];
  const definition = definitions.get(target.planetId);
  if (!definition) return false;
  if (target.kind === 'existing_settlement') {
    const resident = planet.settlements[target.settlementId];
    const terminator = planet.terminatorCities[target.settlementId];
    return resident?.planetId === target.planetId && resident.id === target.settlementId
      || terminator?.planetId === target.planetId && terminator.id === target.settlementId;
  }
  if (target.kind === 'ordinary_founding') {
    const focus = focuses.get(target.primaryFocus);
    return definition.regions.some(region => region.id === target.regionId)
      && !hasResident(planet, target.settlementId)
      && focus !== undefined && isSettlementFocusPermitted(focus, target.planetId, target.environment);
  }
  const project = planet.cloudSettlementProjects[target.projectId];
  const site = cloudSites.get(target.siteId);
  return target.planetId === 'venus' && project?.id === target.projectId
    && project.name === target.name && project.siteId === target.siteId
    && project.primaryFocus === target.primaryFocus
    && project.investmentPresetId === target.investmentPresetId
    && site?.allowedFocuses.includes(target.primaryFocus) === true
    && !hasResident(planet, target.settlementId);
}

function hasResident(planet: ColonizationState['mars'], settlementId: string): boolean {
  return Object.hasOwn(planet.settlements, settlementId)
    || Object.hasOwn(planet.terminatorCities, settlementId)
    || Object.hasOwn(planet.researchOutposts, settlementId);
}

function hasTransitOwner(
  transit: EarthSettlerTransit,
  planetId: ColonizationPlanetId,
): boolean {
  return transit.target.planetId === planetId;
}
