import type { ColonizationPlanetDefinition, ColonizationPlanetId } from '@app/core/models';
import type { PocGeographyMap } from '../../models/colonization-geography.model';
import { parsePocGeographyMap } from '../../models/colonization-poc-geography.validation';
import { freezeColonizationContracts } from './colonization-contract-freeze';

export class ColonizationPocGeographyCatalog {
  private maps: ReadonlyMap<ColonizationPlanetId, PocGeographyMap> | null = null;

  load(values: readonly unknown[], definitions: readonly ColonizationPlanetDefinition[]): void {
    const next = new Map<ColonizationPlanetId, PocGeographyMap>();
    for (const definition of definitions) {
      const candidates = values.filter(value => isRecord(value) &&
        value['planetId'] === definition.planetId);
      if (candidates.length !== 1) {
        throw new Error(`Expected one provisional map for ${definition.planetId}`);
      }
      next.set(definition.planetId, freezeColonizationContracts(
        parsePocGeographyMap(candidates[0], definition)));
    }
    if (values.length !== next.size) throw new Error('Unexpected provisional colonization map');
    this.maps = next;
  }

  getMap(planetId: ColonizationPlanetId): PocGeographyMap {
    const map = this.maps?.get(planetId);
    if (!map) throw new Error(`DataService: provisional map for "${planetId}" not loaded`);
    return map;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
