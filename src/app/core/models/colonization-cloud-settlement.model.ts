import type { InvestmentPresetId } from './colonization.model';
import type { ResourceStore } from './mercury-state.model';
import type { VenusTransitionCapability } from './colonization-transition.model';
import type { CloudSettlementFocus } from './colonization-settlement.model';

export type CloudSettlementOperatingState =
  | 'natural_buoyancy'
  | 'decision_required'
  | 'active_lift'
  | 'descent_planned'
  | 'submergence_planned'
  | 'grounded'
  | 'submerged'
  | 'lost';

export type CloudSettlementBuoyancyChoice = 'active_lift' | 'descent' | 'submerge';

export interface CloudSettlementAltitudeConfig {
  readonly initialKm: number;
  readonly minimumNaturalKm: number;
  readonly descentStartPhaseProgress: number;
  readonly descentEndPhaseProgress: number;
}

export interface CloudSettlementPowerConfig {
  readonly lifeSupportGw: number;
  readonly activeLiftGw: number;
}

export interface CloudSettlementPopulationConfig {
  readonly establishedThreshold: number;
  readonly developedThreshold: number;
  readonly highlyDevelopedThreshold: number;
  readonly hardCapacity: number;
}

export interface CloudSettlementConfig {
  readonly capabilityActionId: string;
  readonly maximumSettlements: number;
  readonly componentIds: readonly string[];
  readonly population: CloudSettlementPopulationConfig;
  readonly altitude: CloudSettlementAltitudeConfig;
  readonly power: CloudSettlementPowerConfig;
  readonly transitionCapabilities: readonly VenusTransitionCapability[];
}

export interface CloudSettlementBuildProject {
  readonly id: string;
  readonly name: string;
  readonly siteId: string;
  readonly primaryFocus: CloudSettlementFocus;
  readonly settlersCommitted: number;
  readonly investmentPresetId: InvestmentPresetId;
  readonly investedMercuryResources: Readonly<ResourceStore>;
  readonly requiredComponentIds: readonly string[];
  readonly completedComponentIds: readonly string[];
  readonly startedYear: number;
}

export interface CloudSettlementPowerUsage {
  readonly settlementCount: number;
  readonly lifeSupportGw: number;
  readonly activeLiftGw: number;
  readonly totalGw: number;
}
