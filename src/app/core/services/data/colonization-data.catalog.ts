import type {
  ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationRegionDefinition,
  ColonizationSharedData, RegionProjection,
} from '@app/core/models';
import type { TerraformingData } from '@app/core/models';
import { validateColonizationData } from '@app/core/models/colonization.validation';

export class ColonizationDataCatalog {
  private shared: ColonizationSharedData | null = null;
  private planets: readonly ColonizationPlanetDefinition[] = [];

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

  getProjection(planetId: ColonizationPlanetId, regionId: string,
    phaseId: string): RegionProjection | undefined {
    return this.getRegion(planetId, regionId)?.projections.find((item) => item.phaseId === phaseId);
  }
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  Object.values(value as Record<string, unknown>).forEach((child) => deepFreeze(child));
  return Object.freeze(value);
}
