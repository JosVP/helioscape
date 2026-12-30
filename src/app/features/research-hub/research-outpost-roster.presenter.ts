import type { ColonizationState } from '@app/core/models';
import { getResearchOutpostWorldStates } from '@app/core/models/colonization-outpost-world';
import type { DataService } from '@app/core/services/data.service';
import { planetLabel } from './research-hub-presenter';
import type { ResearchOutpostScienceView } from './research-hub-view.model';

export function buildResearchOutpostRoster(state: ColonizationState, data: DataService,
  currentYear: number): ResearchOutpostScienceView[] {
  const catalogs = data.getColonizationContractDefinitions().outpostSites ?? [];
  return getResearchOutpostWorldStates(state).flatMap(world =>
    Object.values(world.researchOutposts).map(outpost => {
      const catalog = catalogs.find(item => item.planetId === world.planetId);
      const site = catalog?.sites.find(item => item.definition.id === outpost.siteId);
      if (!catalog || !site) throw new Error(`Missing authored science site "${outpost.siteId}"`);
      return {
        id: outpost.id, name: outpost.name, planetLabel: planetLabel(world.planetId), siteLabel: site.displayName,
        staff: outpost.population, establishedYear: outpost.establishedYear,
        operatingYears: Math.max(0, currentYear - outpost.establishedYear),
        purpose: catalog.purpose, notice: catalog.notice,
        findings: outpost.findings.map(finding => {
          const event = data.getCultureEvent(finding.cultureEventId);
          if (!event) throw new Error(`Missing authored science event "${finding.cultureEventId}"`);
          return { id: finding.id, title: event.title, dueYear: finding.dueYear, completedYear: finding.completedYear };
        }),
      };
    })).sort((a, b) => a.establishedYear - b.establishedYear || a.id.localeCompare(b.id));
}
