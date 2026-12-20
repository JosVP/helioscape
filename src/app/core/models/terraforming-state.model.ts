import type { PhysicalConditionTargets } from './terraforming-common.model';

export interface EuropaState {
  missionAuthorised: boolean;
  impactYear: number;
  impacted: boolean;
  lifeConfirmed: boolean;
  venusSolarDayResult: number;
  venusOceanCoverageResult: number;
}

export interface DysonShadeOrder {
  readonly orderedYear: number;
  readonly panelCount: number;
  readonly arrivalYear: number;
}

export interface AsteroidDelivery {
  readonly orderedYear: number;
  readonly waterVolume: number;
  readonly mineralCost: number;
  readonly arrivalYear: number;
}

export interface TerraformingActionDelivery {
  readonly actionId: string;
  readonly kind: 'boost' | 'option';
  readonly phaseId?: string;
  readonly orderedYear: number;
  readonly arrivalYear: number;
}

export interface ControlledWaterState {
  readonly capPercent: number;
  readonly initialCoveragePercent: number;
  readonly initialVolumeKm3: number;
  readonly targetVolumeKm3: number;
}

/** Runtime terraforming state. Progress stays derived from year and duration. */
export interface PlanetTerraformingState {
  planetId: string;
  currentPhaseId: string;
  phaseStartYear: number;
  effectivePhaseDuration: number;
  activeChoiceIds: string[];
  activeBoostIds: string[];
  activeAlwaysAvailableIds: string[];
  venusOpeningDecision: 'wild' | 'europa_impact' | null;
  sliderValues: Record<string, number>;
  pendingPhaseEvent: PendingPhaseEvent | null;
  firedPhaseEventIds: string[];
  crossPlanetFlagsSet: string[];
  completedPhaseIds: string[];
  completedPhaseYears: Record<string, number>;
  stateFlags: Record<string, unknown>;
  dysonShadeInTransit: DysonShadeOrder[];
  asteroidDeliveries: AsteroidDelivery[];
  actionDeliveries: TerraformingActionDelivery[];
  waterLevelKm3: number;
  controlledWater: ControlledWaterState | null;
  phaseStartConditions?: PhysicalConditionTargets;
}

export interface PendingPhaseEvent {
  eventId: string;
  phaseId: string;
  firedYear: number;
  deadlineYear: number;
  resolvedResponseId: string | null;
}
