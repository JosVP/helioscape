import type {
  ColonizationPlanetDefinition, ColonizationRegionDefinition, PlanetColonizationState,
} from '@app/core/models';

export function getRelevantColonizationRegions(definition: ColonizationPlanetDefinition,
  state: PlanetColonizationState): readonly ColonizationRegionDefinition[] {
  const founding = state.commitments.filter((commitment) => commitment.kind === 'founding');
  if (Object.keys(state.settlements).length === 0 && founding.length === 0) return definition.regions;
  const occupied = new Set(Object.values(state.settlements)
    .map((settlement) => settlement.regionId).filter((id): id is string => id !== null));
  founding.forEach((commitment) => {
    if (commitment.regionId) occupied.add(commitment.regionId);
  });
  const established = new Set(Object.values(state.settlements)
    .filter((settlement) => settlement.developmentStage !== 'pioneer')
    .map((settlement) => settlement.regionId).filter((id): id is string => id !== null));
  return definition.regions.filter((region) => occupied.has(region.id) ||
    region.strategicLeapAllowed || region.neighborRegionIds.some((id) => established.has(id)));
}
