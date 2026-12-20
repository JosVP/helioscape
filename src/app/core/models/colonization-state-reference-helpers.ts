import type { ColonizationContractDefinitions } from './colonization-contract-definitions.model';
import type { ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationState } from './colonization.model';
import { isSettlementFocusPermitted } from './colonization-focus.validation';
import type { RegionalOrCloudSettlementRecord } from './colonization-settlement.model';

export function hasValidCloudProjectTransport(
  state: ColonizationState,
  planet: ColonizationState['venus'],
  definition: ColonizationPlanetDefinition,
  project: ColonizationState['venus']['cloudSettlementProjects'][string],
): boolean {
  const componentIds = definition.cloudSettlements?.componentIds;
  if (!componentIds || componentIds.length !== 3 ||
      project.requiredComponentIds.length !== componentIds.length ||
      project.requiredComponentIds.some((id, index) => id !== componentIds[index]) ||
      project.completedComponentIds.some(id => !componentIds.includes(id))) return false;
  const owned = [
    ...state.earthSettlerPool.allocations,
    ...planet.earthSettlerTransits,
  ].filter(item => item.target.kind === 'cloud_project' && item.target.projectId === project.id);
  if (owned.length !== 1) return false;
  const transport = owned[0];
  if (!transport || transport.settlers !== project.settlersCommitted ||
      transport.target.kind !== 'cloud_project') return false;
  return transport.target.planetId === 'venus' && transport.target.projectId === project.id &&
    transport.target.settlementId === project.id && transport.target.name === project.name &&
    transport.target.siteId === project.siteId && transport.target.primaryFocus === project.primaryFocus;
}

export function hasValidCloudProjectReach(
  planet: ColonizationState['venus'],
  project: ColonizationState['venus']['cloudSettlementProjects'][string],
  sites: ColonizationContractDefinitions['cloudSites'],
): boolean {
  const siteById = new Map(sites.map(site => [site.definition.id, site]));
  if (!siteById.has(project.siteId)) return false;
  const otherProjects = Object.values(planet.cloudSettlementProjects)
    .filter(candidate => candidate.id !== project.id);
  const residents = Object.values(planet.settlements)
    .filter(settlement => settlement.kind === 'cloud');
  if (residents.length === 0) return otherProjects.length === 0;
  const blockedSites = new Set([
    ...residents.map(settlement => settlement.siteId),
    ...otherProjects.map(candidate => candidate.siteId),
  ]);
  if (blockedSites.has(project.siteId)) return false;
  let frontier = new Set(residents.map(settlement => settlement.siteId));
  const reachable = new Set(frontier);
  for (let hop = 0; hop < 2; hop += 1) {
    const next = new Set<string>();
    for (const siteId of frontier) {
      const site = siteById.get(siteId);
      if (!site) return false;
      for (const neighborId of site.neighborSiteIds) {
        if (!siteById.has(neighborId)) return false;
        if (!blockedSites.has(neighborId) && !reachable.has(neighborId)) next.add(neighborId);
      }
    }
    for (const siteId of next) reachable.add(siteId);
    frontier = next;
  }
  return reachable.has(project.siteId);
}

export function hasValidFundedSupportCohorts(
  cohorts: ColonizationState['mars']['fundedSupportCohorts'],
  settlements: ColonizationState['mars']['settlements'],
  residentIds: ReadonlySet<string>,
): boolean {
  const ids = new Set<string>();
  const supportedPopulation = new Map<string, number>();
  for (const cohort of cohorts) {
    if (!cohort || typeof cohort.id !== 'string' || cohort.id.length === 0 || ids.has(cohort.id) ||
        !residentIds.has(cohort.settlementId) || !Number.isFinite(cohort.arrivalYear)
        || cohort.arrivalYear < 0 || Math.ceil(cohort.arrivalYear) >= Number.MAX_SAFE_INTEGER ||
        !Number.isSafeInteger(cohort.residentCount) || cohort.residentCount <= 0 ||
        (cohort.source !== 'founding' && cohort.source !== 'settler_arrival')) return false;
    const settlement = settlements[cohort.settlementId];
    if (!settlement) return false;
    const total = (supportedPopulation.get(cohort.settlementId) ?? 0) + cohort.residentCount;
    if (!Number.isSafeInteger(total) || total > settlement.population) return false;
    ids.add(cohort.id);
    supportedPopulation.set(cohort.settlementId, total);
  }
  return true;
}

export function isValidSettlementReference(
  settlement: RegionalOrCloudSettlementRecord,
  regionIds: ReadonlySet<string>,
  focuses: ReadonlyMap<string, ColonizationContractDefinitions['focuses'][number]>,
  cloudSites: ReadonlyMap<string, ColonizationContractDefinitions['cloudSites'][number]['definition']>,
): boolean {
  if (settlement.kind === 'cloud') {
    const site = cloudSites.get(settlement.siteId);
    const focus = focuses.get(settlement.primaryFocus);
    return Boolean(site && focus?.cloudAllowed && site.allowedFocuses.includes(settlement.primaryFocus));
  }
  if (!regionIds.has(settlement.regionId) ||
      !isOrdinaryFocusPermitted(settlement.primaryFocus, settlement.planetId,
        settlement.environment, focuses)) return false;
  return settlement.secondaryFocus === null ||
    isOrdinaryFocusPermitted(settlement.secondaryFocus.focus, settlement.planetId,
      settlement.environment, focuses);
}

export function isOrdinaryFocusPermitted(focusId: string, planetId: ColonizationPlanetId,
  environment: 'surface' | 'coastal' | 'underwater',
  focuses: ReadonlyMap<string, ColonizationContractDefinitions['focuses'][number]>): boolean {
  const focus = focuses.get(focusId);
  return focus !== undefined && isSettlementFocusPermitted(focus, planetId, environment);
}

export function isValidAchievement(profileId: string | null, planetId: ColonizationPlanetId,
  profiles: ReadonlyMap<string,
  ColonizationContractDefinitions['profiles'][keyof ColonizationContractDefinitions['profiles']]>): boolean {
  if (profileId === null) return true;
  return profiles.get(profileId)?.planetId === planetId;
}
