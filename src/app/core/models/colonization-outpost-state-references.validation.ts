import type {
  ColonizationState, OuterResearchOutpostPlanetId, ResearchOutpostWorldState,
} from './colonization.model';
import type { PreparedResearchOutpostPlanetData, PreparedResearchOutpostSite } from './colonization-prepared-outpost.model';
import type { ResearchOutpostRecord } from './colonization-site.model';
import { isResearchOutpostRecord } from './colonization-site.validation';
import { isResearchOutpostConstructionProject } from './colonization-outpost-construction.validation';
import { OUTER_RESEARCH_OUTPOST_PLANETS } from './colonization-outpost-world';

export interface ResearchOutpostReferenceClaims {
  readonly residentIds: readonly string[];
  readonly reservedIds: readonly string[];
}

export function getResearchOutpostReferenceClaims(
  planetId: ResearchOutpostWorldState['planetId'],
  planet: ResearchOutpostWorldState,
  catalogs: readonly PreparedResearchOutpostPlanetData[] | undefined,
  regionIds: ReadonlySet<string> | undefined,
): ResearchOutpostReferenceClaims | null {
  const sites = new Map((catalogs ?? []).flatMap(catalog =>
    catalog.sites.map(site => [site.definition.id, site] as const)));
  const projectsByOutpost = new Map(Object.values(planet.researchOutpostProjects)
    .map(project => [project.outpostId, project] as const));
  const usedSiteIds = new Set<string>();
  const residentIds: string[] = [];
  const reservedIds: string[] = [];
  const allIds = new Set<string>();

  for (const [id, outpost] of Object.entries(planet.researchOutposts)) {
    const site = sites.get(outpost.siteId);
    const project = projectsByOutpost.get(outpost.id);
    if (outpost.id !== id || !site || site.definition.planetId !== planetId
      || regionIds && !regionIds.has(site.definition.regionId) || !project || project.completedYear === null
      || project.siteId !== outpost.siteId || project.completedYear !== outpost.establishedYear
      || !isResearchOutpostRecord(outpost, site.project) || !hasMatchingFindings(outpost, site)
      || usedSiteIds.has(outpost.siteId) || allIds.has(outpost.id)) return null;
    usedSiteIds.add(outpost.siteId);
    allIds.add(outpost.id);
    residentIds.push(outpost.id);
  }

  for (const [id, project] of Object.entries(planet.researchOutpostProjects)) {
    const site = sites.get(project.siteId);
    const commissioned = planet.researchOutposts[project.outpostId];
    if (project.id !== id || !site || site.definition.planetId !== planetId
      || regionIds && !regionIds.has(site.definition.regionId)
      || !isResearchOutpostConstructionProject(project, site)
      || allIds.has(project.id) || project.completedYear === null && allIds.has(project.outpostId)
      || project.completedYear !== null && commissioned?.id !== project.outpostId) return null;
    if (project.completedYear === null) {
      if (commissioned || usedSiteIds.has(project.siteId)) return null;
      usedSiteIds.add(project.siteId);
      reservedIds.push(project.outpostId);
    } else if (!commissioned || commissioned.establishedYear !== project.completedYear) {
      return null;
    }
    allIds.add(project.id);
    allIds.add(project.outpostId);
    reservedIds.push(project.id);
  }
  return { residentIds, reservedIds };
}

export function hasValidOuterWorldOutpostReferences(
  state: ColonizationState,
  catalogs: readonly PreparedResearchOutpostPlanetData[] | undefined,
): boolean {
  const reserved = new Set([
    ...Object.keys(state.mars.settlements), ...Object.keys(state.venus.settlements),
    ...Object.keys(state.mars.terminatorCities), ...Object.keys(state.venus.terminatorCities),
    ...Object.keys(state.mars.terminatorProjects), ...Object.keys(state.venus.terminatorProjects),
    ...Object.values(state.mars.terminatorProjects).map(item => item.cityId),
    ...Object.values(state.venus.terminatorProjects).map(item => item.cityId),
    ...Object.keys(state.mars.cloudSettlementProjects), ...Object.keys(state.venus.cloudSettlementProjects),
    ...state.earthSettlerPool.allocations.map(item => item.id),
    ...state.earthSettlerPool.allocations.map(item => `settler-flight:${item.id}`),
    ...state.mars.earthSettlerTransits.map(item => item.id),
    ...state.venus.earthSettlerTransits.map(item => item.id),
    ...state.mars.earthSettlerTransits.map(item => item.allocationId),
    ...state.venus.earthSettlerTransits.map(item => item.allocationId),
    ...[...state.earthSettlerPool.allocations, ...state.mars.earthSettlerTransits,
      ...state.venus.earthSettlerTransits, ...(state.venus.terminatorRelocation?.allocations ?? [])]
      .flatMap(item => item.target.kind === 'ordinary_founding'
        ? [item.target.projectId, item.target.settlementId] : []),
    ...state.mars.commitments.flatMap(item => [item.id, item.settlementId]),
    ...state.venus.commitments.flatMap(item => [item.id, item.settlementId]),
  ]);
  const projectIds = new Set<string>();
  const outpostIds = new Set<string>();
  const recordIds = new Set<string>();
  const sites = new Map((catalogs ?? []).flatMap(catalog =>
    catalog.sites.map(site => [site.definition.id, site] as const)));
  for (const planetId of OUTER_RESEARCH_OUTPOST_PLANETS) {
    const world = state.outerWorldResearchOutposts[planetId];
    if (world.planetId !== planetId
      || !getResearchOutpostReferenceClaims(planetId, world, catalogs, undefined)) return false;
  }
  for (const world of [state.mars, state.venus, ...OUTER_RESEARCH_OUTPOST_PLANETS
    .map(planetId => state.outerWorldResearchOutposts[planetId])]) {
    for (const project of Object.values(world.researchOutpostProjects)) {
      if (reserved.has(project.id) || reserved.has(project.outpostId)
        || projectIds.has(project.id) || outpostIds.has(project.outpostId)
        || projectIds.has(project.outpostId) || outpostIds.has(project.id)
        || !sites.has(project.siteId)) return false;
      projectIds.add(project.id);
      outpostIds.add(project.outpostId);
    }
    for (const outpost of Object.values(world.researchOutposts)) {
      if (reserved.has(outpost.id) || projectIds.has(outpost.id) || !outpostIds.has(outpost.id)
        || recordIds.has(outpost.id)) return false;
      recordIds.add(outpost.id);
    }
  }
  return true;
}

function hasMatchingFindings(record: ResearchOutpostRecord, site: PreparedResearchOutpostSite): boolean {
  return record.findings.length === site.findings.length && record.findings.every((finding, index) => {
    const authored = site.findings[index];
    return authored !== undefined && finding.id === authored.id
      && finding.cultureEventId === authored.cultureEventId
      && Math.abs(finding.dueYear - record.establishedYear - authored.yearsAfterCommissioning)
        <= site.project.findingVariationYears;
  });
}
