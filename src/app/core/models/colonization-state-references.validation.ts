import type { ColonizationContractDefinitions } from './colonization-contract-definitions.model';
import type { ColonizationPlanetDefinition, ColonizationState } from './colonization.model';
import type { ColonizationPlanetId } from './colonization.model';
import type { PlanetState } from './planet-state.model';
import type { RegionalOrCloudSettlementRecord } from './colonization-settlement.model';
import { hasValidSettlerTransportReferences } from './colonization-settler-references.validation';
import { isTerminatorCityRecord } from './colonization-site.validation';
import { hasValidTerminatorConstructionReferences } from './colonization-terminator-construction-references.validation';
import { getTerminatorRelocationReferenceClaims } from './colonization-terminator-relocation-references.validation';
import { getResearchOutpostReferenceClaims } from './colonization-outpost-state-references.validation';
import { hasValidOuterWorldOutpostReferences } from './colonization-outpost-state-references.validation';
import {
  hasValidCloudProjectReach, hasValidCloudProjectTransport, hasValidFundedSupportCohorts,
  isOrdinaryFocusPermitted, isValidAchievement, isValidSettlementReference,
} from './colonization-state-reference-helpers';

export interface ColonizationReferenceCatalog {
  readonly planets: readonly ColonizationPlanetDefinition[];
  readonly contracts: ColonizationContractDefinitions;
}

export function hasColonizationStateReferences(state: Partial<ColonizationState>): boolean {
  const allocations = state.earthSettlerPool?.allocations;
  if (Array.isArray(allocations) && allocations.length > 0) return true;
  if (Object.values(state.outerWorldResearchOutposts ?? {}).some(world =>
    Object.keys(world.researchOutposts).length > 0
    || Object.keys(world.researchOutpostProjects).length > 0)) return true;
  return (['mars', 'venus'] as const).some(planetId => {
    const planet = state[planetId];
    if (!planet) return false;
    if (Array.isArray(planet.earthSettlerTransits) && planet.earthSettlerTransits.length > 0) return true;
    return Object.keys(planet.settlements).length > 0 ||
      Object.keys(planet.terminatorCities).length > 0 ||
      Object.keys(planet.terminatorProjects).length > 0 ||
      planet.terminatorRelocation !== null ||
      Object.keys(planet.researchOutposts).length > 0 ||
      Object.keys(planet.researchOutpostProjects).length > 0 ||
    !Array.isArray(planet.fundedSupportCohorts) || planet.fundedSupportCohorts.length > 0 ||
      planet.commitments.length > 0 ||
      Object.keys(planet.cloudSettlementProjects).length > 0 ||
      Object.keys(planet.venusTransitions).length > 0 ||
      planet.milestoneHistory.civilizationAchievement !== null ||
      planet.milestoneHistory.terraformingCompletionAchievement !== null ||
      Object.keys(planet.milestoneHistory.highlyDevelopedSettlementYears).length > 0 ||
      Object.keys(planet.historicalFacts.centennials).length > 0 ||
      planet.historicalFacts.firstMillion !== null ||
      planet.historicalFacts.firstSurfaceDescent !== null ||
      planet.historicalFacts.formerCapitalSettlementIds.length > 0 ||
      planet.historicalFacts.capitalOvertaking !== null;
  });
}

export function hasValidColonizationAggregatePopulation(state: ColonizationState,
  planets: Record<string, PlanetState>): boolean {
  for (const planetState of [state.mars, state.venus]) {
    const planet = planets[planetState.planetId];
    if (!planet) return false;
    const population = [...Object.values(planetState.settlements),
      ...Object.values(planetState.terminatorCities), ...Object.values(planetState.researchOutposts)]
      .reduce((total, resident) => total + resident.population, 0);
    if (planet.population !== population) return false;
  }
  for (const planetState of Object.values(state.outerWorldResearchOutposts)) {
    const population = Object.values(planetState.researchOutposts)
      .reduce((total, outpost) => total + outpost.population, 0);
    const planet = planets[planetState.planetId];
    if (planetState.planetId === 'europa' || planetState.planetId === 'enceladus') {
      if (planet) return false;
      continue;
    }
    if (!planet) {
      if (population !== 0) return false;
      continue;
    }
    if (planet.population !== population) return false;
  }
  return true;
}

export function hasValidColonizationStateReferences(state: ColonizationState,
  catalog: ColonizationReferenceCatalog): boolean {
  const definitions = new Map(catalog.planets.map(definition => [definition.planetId, definition]));
  if (definitions.size !== catalog.planets.length || definitions.size !== 2) return false;
  if (!hasValidSettlerTransportReferences(state, catalog)) return false;
  const focuses = new Map(catalog.contracts.focuses.map(focus => [focus.id, focus]));
  const cloudSites = new Map(catalog.contracts.cloudSites
    .map(site => [site.definition.id, site.definition]));
  const profiles = new Map(Object.values(catalog.contracts.profiles).map(profile => [profile.id, profile]));
  const outpostCatalogs = catalog.contracts.outpostSites;

  for (const planetId of ['mars', 'venus'] as const) {
    const planet = state[planetId];
    const definition = definitions.get(planetId);
    if (!definition || planet.planetId !== planetId ||
        !Array.isArray(planet.fundedSupportCohorts)) return false;
    const regionIds = new Set(definition.regions.map(region => region.id));
    const occupiedRegions = new Set<string>();
    const occupiedCloudSites = new Set<string>();
    const residentIds = new Set<string>();
    const reservedIds = new Set<string>();
    for (const [id, settlement] of Object.entries(planet.settlements)) {
      if (settlement.id !== id || settlement.planetId !== planetId ||
          residentIds.has(settlement.id) ||
          !isValidSettlementReference(settlement, regionIds, focuses, cloudSites)) return false;
      residentIds.add(settlement.id);
      if (settlement.kind === 'ordinary') {
        if (occupiedRegions.has(settlement.regionId)) return false;
        occupiedRegions.add(settlement.regionId);
      } else {
        const cloudCapacity = definition.cloudSettlements?.population.hardCapacity;
        if (occupiedCloudSites.has(settlement.siteId) || cloudCapacity === undefined
          || settlement.population > cloudCapacity) return false;
        occupiedCloudSites.add(settlement.siteId);
      }
    }
    if (!hasValidFundedSupportCohorts(planet.fundedSupportCohorts, planet.settlements, residentIds)) {
      return false;
    }

    for (const [id, city] of Object.entries(planet.terminatorCities)) {
      const project = catalog.contracts.terminator;
      if (planetId !== 'venus' || city.id !== id || residentIds.has(city.id) ||
          !project || !isTerminatorCityRecord(city, project.definition)) return false;
      residentIds.add(city.id);
    }

    const projectDefinition = catalog.contracts.terminator?.definition;
    if (!hasValidTerminatorConstructionReferences(planetId, planet.terminatorCities,
      planet.terminatorProjects, residentIds, reservedIds, projectDefinition)) return false;
    for (const project of Object.values(planet.terminatorProjects)) {
      reservedIds.add(project.id);
      if (project.kind === 'terminator_commission' && project.completedYear === null) {
        reservedIds.add(project.cityId);
      }
    }

    const outpostClaims = getResearchOutpostReferenceClaims(planetId, planet, outpostCatalogs, regionIds);
    if (!outpostClaims || outpostClaims.residentIds.some(id => residentIds.has(id) || reservedIds.has(id))
      || outpostClaims.reservedIds.some(id => residentIds.has(id) || reservedIds.has(id))) return false;
    outpostClaims.residentIds.forEach(id => residentIds.add(id));
    outpostClaims.reservedIds.forEach(id => reservedIds.add(id));

    for (const commitment of planet.commitments) {
      if (commitment.planetId !== planetId) return false;
      if (commitment.kind === 'founding') {
        if (residentIds.has(commitment.settlementId) || reservedIds.has(commitment.settlementId) ||
            !regionIds.has(commitment.regionId) || occupiedRegions.has(commitment.regionId) ||
            !isOrdinaryFocusPermitted(commitment.primaryFocus, planetId,
              commitment.environment, focuses)) return false;
        occupiedRegions.add(commitment.regionId);
        reservedIds.add(commitment.settlementId);
      }
      reservedIds.add(commitment.settlementId);
    }

    for (const [id, project] of Object.entries(planet.cloudSettlementProjects)) {
      const site = cloudSites.get(project.siteId);
      if (planetId !== 'venus' || project.id !== id || residentIds.has(project.id) ||
          reservedIds.has(project.id) ||
          occupiedCloudSites.has(project.siteId) || !site?.allowedFocuses.includes(project.primaryFocus)) {
        return false;
      }
      if (!hasValidCloudProjectTransport(state, planet, definition, project) ||
          !hasValidCloudProjectReach(planet, project, catalog.contracts.cloudSites)) return false;
      occupiedCloudSites.add(project.siteId);
      reservedIds.add(project.id);
    }

    for (const [settlementId, transition] of Object.entries(planet.venusTransitions)) {
      const route = definitions.get('venus')?.cloudSettlements?.transitionCapabilities
        .find(item => item.id === transition.capabilityId && item.path === transition.path);
      const settlementExists = Object.hasOwn(planet.settlements, settlementId);
      const validDestination = transition.path === 'remain_aloft'
        ? transition.destinationRegionId === null && transition.destinationEnvironment === null
        : transition.destinationRegionId !== null &&
          (transition.path === 'terrestrial'
            ? transition.destinationEnvironment === 'surface' || transition.destinationEnvironment === 'coastal'
            : transition.destinationEnvironment === 'coastal' || transition.destinationEnvironment === 'underwater');
      if (planetId !== 'venus' || !settlementExists || !route ||
          transition.destinationRegionId !== null && !regionIds.has(transition.destinationRegionId) ||
          !validDestination) return false;
    }

    const relocationClaims = getTerminatorRelocationReferenceClaims(planetId, planet,
      regionIds, catalog.contracts.focuses);
    if (!relocationClaims) return false;
    for (const regionId of relocationClaims.regionIds) {
      if (occupiedRegions.has(regionId)) return false;
      occupiedRegions.add(regionId);
    }
    for (const id of relocationClaims.reservedIds) {
      if (residentIds.has(id) || reservedIds.has(id)) return false;
      reservedIds.add(id);
    }

    const history = planet.milestoneHistory;
    if (!isValidAchievement(history.civilizationAchievement?.profileId ?? null, planetId, profiles) ||
        !isValidAchievement(history.terraformingCompletionAchievement?.profileId ?? null,
          planetId, profiles)) return false;
  }
  return hasValidOuterWorldOutpostReferences(state, outpostCatalogs);
}
