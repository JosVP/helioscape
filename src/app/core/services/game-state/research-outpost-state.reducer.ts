import type {
  ColonizationState, ResearchOutpostConstructionProject, ResearchOutpostRecord,
} from '@app/core/models';
import type { PreparedResearchOutpostSite } from '../../models/colonization-prepared-outpost.model';
import { isResearchOutpostConstructionProject } from '../../models/colonization-outpost-construction.validation';
import { isResearchOutpostPlanetId, getResearchOutpostWorldState, updateResearchOutpostWorldState } from '../../models/colonization-outpost-world';

export interface CompleteResearchOutpostResult {
  readonly state: ColonizationState;
  readonly accepted: boolean;
}

export function completeResearchOutpostComponent(
  state: ColonizationState,
  projectId: string,
  componentId: string,
  year: number,
  site: PreparedResearchOutpostSite | undefined,
): CompleteResearchOutpostResult {
  if (!site || !Number.isSafeInteger(year) || year < 0 ||
      !isResearchOutpostPlanetId(site.definition.planetId)) {
    return unchanged(state);
  }
  const planet = getResearchOutpostWorldState(state, site.definition.planetId);
  const project = planet.researchOutpostProjects[projectId];
  if (!project || !isResearchOutpostConstructionProject(project, site) ||
      project.requiredComponentId !== componentId || project.completedYear !== null ||
      project.completedComponentIds.length !== 0 || project.startedYear > year ||
      Object.hasOwn(planet.researchOutposts, project.outpostId) ||
      site.project.population !== 100) return unchanged(state);

  const findings = site.findings.map(finding => ({
    id: finding.id,
    cultureEventId: finding.cultureEventId,
    dueYear: year + finding.yearsAfterCommissioning
      + Math.floor(Math.random() * (2 * site.project.findingVariationYears + 1))
      - site.project.findingVariationYears,
    completedYear: null,
  }));
  if (findings.some(finding => !Number.isSafeInteger(finding.dueYear) || finding.dueYear < year)) {
    return unchanged(state);
  }

  const outpost: ResearchOutpostRecord = {
    kind: 'outpost',
    id: project.outpostId,
    name: project.name,
    planetId: project.planetId,
    population: site.project.population,
    progress: {
      naturalGrowth: 0,
      production: { food: 0, minerals: 0, components: 0 },
    },
    siteId: project.siteId,
    establishedYear: year,
    findings,
  };
  const completedProject: ResearchOutpostConstructionProject = {
    ...project,
    completedComponentIds: [componentId],
    completedYear: year,
  };
  return {
    state: updateResearchOutpostWorldState(state, project.planetId, {
      ...planet,
      researchOutposts: { ...planet.researchOutposts, [outpost.id]: outpost },
      researchOutpostProjects: { ...planet.researchOutpostProjects, [project.id]: completedProject },
    }),
    accepted: true,
  };
}

function unchanged(state: ColonizationState): CompleteResearchOutpostResult {
  return { state, accepted: false };
}
