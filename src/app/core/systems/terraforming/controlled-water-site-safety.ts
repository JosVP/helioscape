import type { ColonizationState, PreparedResearchOutpostSite } from '@app/core/models';
import type { ColonizationPlanetId } from '@app/core/models/colonization.model';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';
import type { DataService } from '@app/core/services/data.service';

const FLOOD_BLOCKER = 'We cannot import water while a surface site or its planned settlement could flood.';
const OUTPOST_BLOCKER = 'We cannot build this surface outpost where controlled water could flood it.';

/** Controlled imports reveal the 50% artwork even when the saved cap is 52%. */
export function isControlledWaterSafeRegion(data: DataService, planetId: ColonizationPlanetId,
  regionId: string): boolean {
  const band = data.getColonizationPocGeography(planetId).oceanHeightBands[regionId];
  return Number.isSafeInteger(band) && band >= 5;
}

function isControlledWaterSafeOutpost(data: DataService, planetId: ColonizationPlanetId,
  regionId: string): boolean {
  const band = data.getColonizationPocGeography(planetId).oceanHeightBands[regionId];
  // NOTE: Outpost coordinates have no authored dry-site guarantee within a coastal region.
  return Number.isSafeInteger(band) && band > 5;
}

export function controlledWaterSiteBlocker(data: DataService, state: ColonizationState,
  planetId: string): string | null {
  if (planetId !== 'mars' && planetId !== 'venus') return null;
  const planet = state[planetId];
  const regions: string[] = [];
  for (const settlement of Object.values(planet.settlements)) {
    if (settlement.kind === 'ordinary' && settlement.environment !== 'underwater') {
      regions.push(settlement.regionId);
    }
  }
  for (const commitment of planet.commitments) {
    if (commitment.environment !== 'underwater') regions.push(commitment.regionId);
  }
  const addTarget = (target: PreparedSettlerTarget): void => {
    if (target.kind === 'ordinary_founding' && target.planetId === planetId
      && target.environment !== 'underwater') regions.push(target.regionId);
  };
  state.earthSettlerPool.allocations.forEach(allocation => addTarget(allocation.target));
  planet.earthSettlerTransits.forEach(transit => addTarget(transit.target));
  planet.terminatorRelocation?.allocations.forEach(allocation => addTarget(allocation.target));

  const sites = [...Object.values(planet.researchOutposts), ...Object.values(planet.researchOutpostProjects)];
  if (sites.length) {
    const catalog = data.getColonizationContractDefinitions().outpostSites
      ?.find(item => item.planetId === planetId);
    for (const item of sites) {
      const site = catalog?.sites.find(candidate => candidate.definition.id === item.siteId);
      if (!site) return FLOOD_BLOCKER;
      if ((!site.deploymentPlatform || site.deploymentPlatform === 'surface_outpost')
        && !isControlledWaterSafeOutpost(data, planetId, site.definition.regionId)) return FLOOD_BLOCKER;
    }
  }
  return regions.some(regionId => !isControlledWaterSafeRegion(data, planetId, regionId))
    ? FLOOD_BLOCKER : null;
}

export function controlledWaterOutpostBlocker(data: DataService, site: PreparedResearchOutpostSite,
  controlledImports: boolean): string | null {
  const planetId = site.definition.planetId;
  if (!controlledImports || (planetId !== 'mars' && planetId !== 'venus')
    || site.deploymentPlatform && site.deploymentPlatform !== 'surface_outpost') return null;
  return isControlledWaterSafeOutpost(data, planetId, site.definition.regionId) ? null : OUTPOST_BLOCKER;
}
