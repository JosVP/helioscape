import type { MercuryComponent } from '../../models/mercury-data.model';
import type { PreparedResearchOutpostPlanetData } from '../../models/colonization-prepared-outpost.model';

export function getResearchOutpostMercuryComponent(id: string,
  catalogs: readonly PreparedResearchOutpostPlanetData[] | undefined): MercuryComponent | undefined {
  const site = catalogs?.flatMap(catalog => catalog.sites)
    .find(candidate => candidate.componentId === id);
  if (!site) return undefined;
  return {
    id,
    displayName: site.componentDisplayName,
    description: site.componentDescription,
    buildTimeYears: site.project.commissioning.durationYears,
    cost: { ...site.project.commissioning.mercuryCost },
    unlockCondition: site.project.unlockConditionId,
    maxInstances: null,
    targetEffect: 'research_outpost_component',
    projectOnly: 'research_outpost',
    icon: site.componentIcon,
  };
}

export function validateResearchOutpostMercuryComponents(
  catalogs: readonly PreparedResearchOutpostPlanetData[],
  getComponent: (id: string) => MercuryComponent | undefined,
): void {
  for (const catalog of catalogs) {
    for (const site of catalog.sites) {
      const component = getComponent(site.componentId);
      const cost = site.project.commissioning.mercuryCost;
      if (component?.projectOnly !== 'research_outpost'
        || component.targetEffect !== 'research_outpost_component'
        || component.buildTimeYears !== site.project.commissioning.durationYears
        || component.cost.commonOre !== cost.commonOre
        || component.cost.rareMetals !== cost.rareMetals
        || component.cost.polarVolatiles !== cost.polarVolatiles) {
        throw new Error(`DataService: invalid Mercury component binding for outpost "${site.definition.id}"`);
      }
    }
  }
}
