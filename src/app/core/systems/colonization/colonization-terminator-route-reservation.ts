import type { PlanetColonizationState } from '../../models/colonization.model';

type TerminatorProjectState = Pick<PlanetColonizationState, 'terminatorCities' | 'terminatorProjects'>;

export function getTerminatorReservedRouteRegionIds(
  routeRegionIds: readonly string[] | null,
  state: TerminatorProjectState,
  mirrorsOperational: boolean,
  physicallySpun: boolean,
): readonly string[] | null {
  if (!Array.isArray(routeRegionIds) || routeRegionIds.length === 0
    || routeRegionIds.some(id => typeof id !== 'string' || id.trim().length === 0)
    || new Set(routeRegionIds).size !== routeRegionIds.length) return null;
  const cityExists = Object.keys(state.terminatorCities).length > 0;
  const projectUnderConstruction = Object.values(state.terminatorProjects)
    .some(project => project.completedYear === null);
  const routeIsActive = !mirrorsOperational && !physicallySpun;
  return routeIsActive || cityExists || projectUnderConstruction
    ? routeRegionIds : [];
}
