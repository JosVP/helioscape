import type { ColonizationPlanetDefinition, PlanetColonizationState, PocGeographyMap,
  RegionCoordinates } from '@app/core/models';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';

interface Projection {
  readonly xPercent: number;
  readonly yPercent: number;
  readonly visible: boolean;
}

export function canShowColonizationSuggestions(state: PlanetColonizationState,
  dismissed: boolean, hasTransportClaims = false): boolean {
  return !dismissed && state.isUnlocked &&
    state.unlockedSettlementTypes.some(type => type === 'surface' || type === 'marine') &&
    Object.keys(state.settlements).length === 0 &&
    !state.commitments.some(item => item.kind === 'founding') &&
    Object.keys(state.cloudSettlementProjects).length === 0 && !hasTransportClaims;
}

export function getColonizationSuggestionViews(map: PocGeographyMap,
  definition: ColonizationPlanetDefinition, state: PlanetColonizationState,
  dismissed: boolean, selectedRegionId: string | null,
  project: (coordinates: RegionCoordinates) => Projection, hasTransportClaims = false): ColonizationMarkerView[] {
  if (!canShowColonizationSuggestions(state, dismissed, hasTransportClaims)) return [];
  return [...map.recommendations ?? []].sort((a, b) => a.order - b.order).flatMap(item => {
    const region = definition.regions.find(entry => entry.id === item.regionId);
    const anchor = map.boundaries.find(entry => entry.regionId === item.regionId)?.interiorAnchor;
    if (!region || !anchor) throw new Error('Suggestion requires its region and geographic anchor');
    const projection = project({ latitude: anchor[1], longitude: anchor[0] });
    if (!projection.visible) return [];
    return [{ regionId: item.regionId, label: 'Suggested start',
      ariaLabel: `Suggested start: ${region.displayName}. ${item.reason} Select region.`,
      kind: 'suggestion', xPercent: projection.xPercent, yPercent: projection.yPercent,
      selected: selectedRegionId === item.regionId, populationScale: 1, stage: null,
      roleIcons: [], projectionOverlay: null } satisfies ColonizationMarkerView];
  });
}
