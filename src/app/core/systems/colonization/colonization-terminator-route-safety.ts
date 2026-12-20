import type { PocVenusVisuals } from '../../models/colonization-poc-venus-visual.model';
import type { PreparedTerminatorProject } from '../../models/colonization-prepared-terminator-project.model';
import type { GeographicGeometry, RegionBoundary } from '../../models/colonization-geometry.model';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';
import type { TerraformingPhase } from '../../models/terraforming-phase.model';
import { isPreparedTerminatorProject } from '../../models/colonization-prepared-terminator-project.validation';

export interface TerminatorRouteSafetyQuery {
  readonly project: PreparedTerminatorProject | null;
  readonly visuals: PocVenusVisuals | null;
  readonly regionBoundaries: readonly Pick<RegionBoundary, 'regionId' | 'geometry'>[] | null;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly europaImpacted: boolean;
  readonly mirrorsOperational: boolean;
  readonly phases: readonly Pick<TerraformingPhase, 'id' | 'order' | 'pathVariant'>[];
}

export type TerminatorRouteSafetyResult =
  | { readonly status: 'safe'; readonly routeRegionIds: readonly string[] }
  | { readonly status: 'approval_required'; readonly reason: 'route_data' | 'terraforming_path' }
  | { readonly status: 'blocked'; readonly reason: 'invalid_route' | 'unknown_route_region'
      | 'route_geometry' | 'physical_spin' | 'mirrors_operational' | 'cooling_incomplete'
      | 'unsafe_future_phase' };

export function evaluateTerminatorRouteSafety(input: TerminatorRouteSafetyQuery): TerminatorRouteSafetyResult {
  if (!input.project || !input.visuals || !input.regionBoundaries) {
    return { status: 'approval_required', reason: 'route_data' };
  }
  if (!isPreparedTerminatorProject(input.project) || !input.project.route) {
    return { status: 'approval_required', reason: 'route_data' };
  }
  const route = input.project.route;
  if (input.project.routeRegionIds.some(id => !input.regionBoundaries?.some(boundary =>
    boundary.regionId === id))) {
    return { status: 'blocked', reason: 'unknown_route_region' };
  }
  const points = input.visuals.terminatorRoute;
  if (points.length !== route.segments.length + 1
    || points.some((point, index) => point[1] !== route.latitudeDegrees
      || point[0] !== (index === points.length - 1
        ? route.segments[index - 1]?.endLongitudeDegrees
        : route.segments[index]?.startLongitudeDegrees))) {
    return { status: 'blocked', reason: 'route_geometry' };
  }
  if (route.segments.some(segment => regionAt(segment.startLongitudeDegrees
    + (segment.endLongitudeDegrees - segment.startLongitudeDegrees) / 2,
  route.latitudeDegrees, input.regionBoundaries ?? []) !== segment.regionId)) {
    return { status: 'blocked', reason: 'route_geometry' };
  }
  if (!input.terraforming) return { status: 'approval_required', reason: 'terraforming_path' };
  if (input.europaImpacted || input.terraforming?.venusOpeningDecision !== 'wild') {
    return { status: 'blocked', reason: 'physical_spin' };
  }
  if (input.mirrorsOperational) return { status: 'blocked', reason: 'mirrors_operational' };
  const selectedPhases = input.phases.filter(phase =>
    phase.pathVariant === undefined || phase.pathVariant === 'wild_venus')
    .slice().sort((left, right) => left.order - right.order);
  const coolingIndex = selectedPhases.findIndex(phase => phase.id === 'venus_phase_1_cooling');
  const currentIndex = selectedPhases.findIndex(phase => phase.id === input.terraforming?.currentPhaseId);
  if (coolingIndex < 0 || currentIndex <= coolingIndex
    || !input.terraforming.completedPhaseIds.includes('venus_phase_1_cooling')) {
    return { status: 'blocked', reason: 'cooling_incomplete' };
  }
  const validPhaseIds = new Set(input.phases.map(phase => phase.id));
  const requiredPhaseIds = selectedPhases.slice(currentIndex).map(phase => phase.id);
  if (route.segments.some(segment => segment.safePhaseIds.some(id => !validPhaseIds.has(id))
    || requiredPhaseIds.some(id => !segment.safePhaseIds.includes(id)))) {
    return { status: 'blocked', reason: 'unsafe_future_phase' };
  }
  return { status: 'safe', routeRegionIds: input.project.routeRegionIds };
}

function regionAt(longitude: number, latitude: number,
  boundaries: readonly Pick<RegionBoundary, 'regionId' | 'geometry'>[]): string | null {
  const matches = boundaries.filter(boundary => contains(boundary.geometry, longitude, latitude));
  return matches.length === 1 ? matches[0]?.regionId ?? null : null;
}

function contains(geometry: GeographicGeometry, longitude: number, latitude: number): boolean {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(rings => ringContains(rings[0] ?? [], longitude, latitude)
    && !rings.slice(1).some(ring => ringContains(ring, longitude, latitude)));
}

function ringContains(ring: readonly (readonly [number, number])[],
  longitude: number, latitude: number): boolean {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const point = ring[index];
    const prior = ring[previous];
    if (!point || !prior) continue;
    const crosses = (point[1] > latitude) !== (prior[1] > latitude)
      && longitude < (prior[0] - point[0]) * (latitude - point[1]) / (prior[1] - point[1]) + point[0];
    if (crosses) inside = !inside;
  }
  return inside;
}
