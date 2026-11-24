import type {
  ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationRegionDefinition,
  ColonizationSharedData,
} from '@app/core/models';
import type { TerraformingData } from '@app/core/models';
import { validateColonizationData } from '@app/core/models/colonization.validation';
import { ColonizationContractCatalog } from './colonization-contract.catalog';

export class ColonizationDataCatalog {
  readonly contracts = new ColonizationContractCatalog();
  private shared: ColonizationSharedData | null = null;
  private planets: readonly ColonizationPlanetDefinition[] = [];

  loadContracts(definitions: unknown): void { this.contracts.loadContracts(definitions); }

  load(shared: ColonizationSharedData, planets: readonly ColonizationPlanetDefinition[],
    terraforming: TerraformingData, cultureEventIds?: ReadonlySet<string>): void {
    validateColonizationData(shared, planets, terraforming, undefined, cultureEventIds);
    this.shared = deepFreeze(shared);
    this.planets = deepFreeze([...planets]);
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
