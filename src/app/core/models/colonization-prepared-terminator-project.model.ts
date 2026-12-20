import type { TerminatorProjectDefinition } from './colonization-special-project.model';

export interface PreparedTerminatorRouteSegment {
  readonly startLongitudeDegrees: number;
  readonly endLongitudeDegrees: number;
  readonly regionId: string;
  readonly structure: 'reclaimed_causeway' | 'short_bridge';
  readonly safePhaseIds: readonly string[];
}

export interface PreparedTerminatorRoute {
  readonly purpose: 'poc';
  readonly notice: string;
  readonly latitudeDegrees: number;
  readonly segments: readonly PreparedTerminatorRouteSegment[];
}

export interface PreparedTerminatorProject {
  readonly purpose: 'poc';
  readonly notice: string;
  readonly routeRegionIds: readonly string[];
  readonly definition: TerminatorProjectDefinition;
  readonly route?: PreparedTerminatorRoute;
}
