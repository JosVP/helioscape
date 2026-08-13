import type { InvestmentPresetId } from './colonization.model';
import type { ResourceStore } from './mercury-state.model';
import type { VenusTransitionCapability } from './colonization-transition.model';

export type CloudCityOperatingState =
  | 'natural_buoyancy'
  | 'decision_required'
  | 'active_lift'
  | 'descent_planned'
  | 'submergence_planned'
  | 'grounded'
  | 'submerged'
  | 'lost';

export type CloudCityBuoyancyChoice = 'active_lift' | 'descent' | 'submerge';

export interface CloudCityAltitudeConfig {
  readonly initialKm: number;
  readonly minimumNaturalKm: number;
  readonly descentStartPhaseProgress: number;
  readonly descentEndPhaseProgress: number;
}

export interface CloudCityPowerConfig {
  readonly lifeSupportGw: number;
  readonly activeLiftGw: number;
}

export interface CloudCityConfig {
  readonly capabilityActionId: string;
  readonly maximumCities: number;
  readonly componentIds: readonly string[];
  readonly suggestedNames: readonly string[];
  readonly altitude: CloudCityAltitudeConfig;
  readonly power: CloudCityPowerConfig;
  readonly transitionCapabilities: readonly VenusTransitionCapability[];
}

export interface CloudCityBuildProject {
  readonly id: string;
  readonly name: string;
  readonly settlersCommitted: number;
  readonly investmentPresetId: InvestmentPresetId;
  readonly investedMercuryResources: Readonly<ResourceStore>;
  readonly requiredComponentIds: readonly string[];
  readonly completedComponentIds: readonly string[];
  readonly startedYear: number;
}

export interface CloudCityPowerUsage {
  readonly cityCount: number;
  readonly lifeSupportGw: number;
  readonly activeLiftGw: number;
  readonly totalGw: number;
}
