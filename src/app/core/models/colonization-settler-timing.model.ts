import type { VisualOrbitDefinitions } from '../systems/orrery-shipment-scheduling.config';

/** Additive, unfunded proposals only. No runtime approval or dispatch permission. */
export type SettlerTimingResult<T> =
  | { readonly status: 'ready'; readonly proposal: T }
  | { readonly status: 'approval_required'; readonly reason:
      'annual_availability_tuning' | 'launch_schedule_tuning' | 'transit_duration_tuning'
      | 'instantaneous_transport' }
  | { readonly status: 'rejected'; readonly reason:
      'invalid_input' | 'arithmetic_overflow' | 'unsupported_precision' | 'degenerate_orbits' };

export interface SettlerAnnualAvailabilityPolicy {
  readonly settlersPerYear: number;
}

export interface SettlerAnnualAvailabilityQuery {
  readonly afterYear: number;
  readonly throughYear: number;
  readonly policy?: SettlerAnnualAvailabilityPolicy | null;
}

export interface SettlerAnnualAvailabilityProposal {
  readonly firstGrantYear: number | null;
  readonly lastGrantYear: number | null;
  readonly grantCount: number;
  readonly totalSettlers: number;
  readonly settlersPerYear: number;
}

export interface PeriodicSettlerLaunchDefinition {
  readonly kind: 'periodic';
  readonly routeId: string;
  readonly destinationPlanetId: 'mars' | 'venus';
  readonly intervalYears: number;
  /** Cycle zero, the first periodic event; subsequent cycles have nonnegative indices. */
  readonly offsetYear: number;
}

export interface AnalyticalSettlerLaunchDefinition {
  readonly kind: 'analytical';
  readonly routeId: string;
  readonly destinationPlanetId: 'mars' | 'venus';
  readonly orbits: VisualOrbitDefinitions;
  readonly eventDefinition: 'alignment' | 'window_close';
}

export type SettlerLaunchDefinition = PeriodicSettlerLaunchDefinition | AnalyticalSettlerLaunchDefinition;

export interface PreparedSettlerLaunchSchedule {
  readonly source: SettlerLaunchDefinition;
  readonly routeId: string;
  readonly originPlanetId: 'earth';
  readonly destinationPlanetId: 'mars' | 'venus';
  readonly kind: 'periodic' | 'analytical';
  readonly eventDefinition: 'periodic' | 'alignment' | 'window_close';
  readonly anchorYear: number;
  readonly periodYears: number;
}

export interface SettlerLaunchWindowStatus {
  readonly previousEventYear: number | null;
  readonly nextEventYear: number;
  readonly progress: number;
  readonly cycleIndex: number | null;
  readonly cycleId: string | null;
}

export interface SettlerLaunchWindowQuery {
  readonly schedule: PreparedSettlerLaunchSchedule;
  readonly year: number;
}

export interface SettlerLaunchEventsQuery {
  readonly schedule: PreparedSettlerLaunchSchedule;
  readonly afterYear: number;
  readonly throughYear: number;
}

export interface SettlerLaunchEventRange {
  readonly schedule: PreparedSettlerLaunchSchedule;
  readonly afterYear: number;
  readonly throughYear: number;
  readonly firstEventYear: number | null;
  readonly lastEventYear: number | null;
  readonly eventCount: number;
  readonly firstCycleIndex: number | null;
  readonly lastCycleIndex: number | null;
}

export interface SettlerLaunchEvent {
  readonly eventYear: number;
  readonly cycleIndex: number;
  readonly cycleId: string;
}

export interface SettlerTransitTimingQuery {
  readonly launchedYear: number;
  readonly durationYears?: number | null;
  readonly propulsionMode: 'chemical' | 'fusion';
}

export interface SettlerTransitTimingProposal {
  readonly launchedYear: number;
  readonly durationYears: number;
  readonly arrivalYear: number;
  readonly propulsionMode: 'chemical' | 'fusion';
}

export interface SettlerFusionCommitQuery {
  readonly commitYear: number;
  readonly duration?: number | null;
}