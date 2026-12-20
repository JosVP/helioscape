import type {
  ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationRegionDefinition,
  ColonizationSharedData,
} from '@app/core/models';
import type { TerraformingData } from '@app/core/models';
import { validateColonizationData } from '@app/core/models/colonization.validation';
import { isOuterResearchOutpostPlanetId } from '@app/core/models/colonization-outpost-world';
import { ColonizationContractCatalog } from './colonization-contract.catalog';

export class ColonizationDataCatalog {
  readonly contracts = new ColonizationContractCatalog();
  private shared: ColonizationSharedData | null = null;
  private planets: readonly ColonizationPlanetDefinition[] = [];

  loadContracts(definitions: unknown): void { this.contracts.loadContracts(definitions); }

  load(shared: ColonizationSharedData, planets: readonly ColonizationPlanetDefinition[],
    terraforming: TerraformingData, cultureEventIds: ReadonlySet<string>,
    availablePlanetIds: ReadonlySet<string>): void {
    validateColonizationData(shared, planets, terraforming, undefined, cultureEventIds);
    this.validateOutpostReferences(planets, cultureEventIds, availablePlanetIds);
    this.shared = deepFreeze(shared);
    this.planets = deepFreeze([...planets]);
  }

  private validateOutpostReferences(planets: readonly ColonizationPlanetDefinition[],
    cultureEventIds: ReadonlySet<string>, availablePlanetIds: ReadonlySet<string>): void {
    const catalogs = this.contracts.getPreparedOutpostSites();
    const seenSites = new Set<string>();
    for (const catalog of catalogs) {
      const planet = planets.find(item => item.planetId === catalog.planetId);
      const isOuterWorld = isOuterResearchOutpostPlanetId(catalog.planetId);
      if (!planet && (!isOuterWorld || !availablePlanetIds.has(catalog.planetId))) {
        throw new Error(`Colonization data: outpost planet "${catalog.planetId}" is missing`);
      }
      const regions = new Set(planet?.regions.map(region => region.id) ?? []);
      for (const site of catalog.sites) {
        if (site.definition.planetId !== catalog.planetId
          || !isOuterWorld && !regions.has(site.definition.regionId)
          || seenSites.has(site.definition.id)) {
          throw new Error(`Colonization data: invalid outpost site reference "${site.definition.id}"`);
        }
        seenSites.add(site.definition.id);
        if (site.findings[0]?.cultureEventId !== site.definition.discoveryEventId
          || cultureEventIds && site.findings.some(finding => !cultureEventIds.has(finding.cultureEventId))) {
          throw new Error(`Colonization data: invalid outpost finding reference for "${site.definition.id}"`);
        }
      }
    }
  }

  getShared(): ColonizationSharedData {
    if (!this.shared) throw new Error('DataService: colonization data not loaded');
    return this.shared;
  }

  getPlanet(id: ColonizationPlanetId): ColonizationPlanetDefinition {
    const planet = this.planets.find((item) => item.planetId === id);
    if (!planet) throw new Error(`DataService: no colonization data for "${id}"`);
    return planet;
  }

  getAllPlanets(): readonly ColonizationPlanetDefinition[] { return this.planets; }

  getRegion(planetId: ColonizationPlanetId, regionId: string): ColonizationRegionDefinition | undefined {
    return this.getPlanet(planetId).regions.find((region) => region.id === regionId);
  }

}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  Object.values(value as Record<string, unknown>).forEach((child) => deepFreeze(child));
  return Object.freeze(value);
}
