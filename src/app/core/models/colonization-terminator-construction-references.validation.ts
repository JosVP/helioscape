import type { ColonizationPlanetId } from './colonization.model';
import type { TerminatorCityRecord } from './colonization-site.model';
import type { TerminatorConstructionProject } from './colonization-terminator-construction.model';
import type { TerminatorProjectDefinition } from './colonization-special-project.model';
import { isTerminatorConstructionProject } from './colonization-terminator-construction.validation';

export function hasValidTerminatorConstructionReferences(planetId: ColonizationPlanetId,
  cities: Readonly<Record<string, TerminatorCityRecord>>,
  projects: Readonly<Record<string, TerminatorConstructionProject>>,
  residentIds: ReadonlySet<string>, reservedIds: ReadonlySet<string>,
  definition: TerminatorProjectDefinition | undefined): boolean {
  if (Object.keys(cities).length > 1 || Object.keys(projects).length > 0 && !definition) return false;
  const projectIds = new Set(reservedIds);
  let commissionCount = 0;
  let expansionCount = 0;
  for (const [id, project] of Object.entries(projects)) {
    if (planetId !== 'venus' || !definition || project.id !== id ||
        !isTerminatorConstructionProject(project, definition) || project.cityId === id ||
        projectIds.has(id) || residentIds.has(id)) return false;
    projectIds.add(id);
    if (project.kind === 'terminator_commission') {
      commissionCount += 1;
      if (commissionCount > 1) return false;
      const city = cities[project.cityId];
      if (project.completedYear === null) {
        if (city || Object.keys(cities).length > 0 ||
            projectIds.has(project.cityId) || residentIds.has(project.cityId)) return false;
        projectIds.add(project.cityId);
      } else if (!city || city.commissionedYear !== project.completedYear) {
        return false;
      }
    } else {
      expansionCount += 1;
      if (!cities[project.cityId]) return false;
    }
  }
  return definition === undefined || expansionCount <= definition.maximumExpansionModules;
}
