import type {
  ColonizationPlanetDefinition, ColonizationRegionDefinition, PlanetColonizationState,
} from '@app/core/models';

export function getRelevantColonizationRegions(definition: ColonizationPlanetDefinition,
  _state: PlanetColonizationState): readonly ColonizationRegionDefinition[] {
  return definition.regions;
}
