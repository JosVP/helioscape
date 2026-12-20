import type { PlanetUnlockStatus } from './game-state.model';
import type {
  ColonizationPlanetId, SettlementDevelopmentStage,
} from './colonization.model';
import type { ColonizationHistoryKind } from './colonization-history.model';

export interface TechUnlockedEvent { planetId: string; nodeId: string; }
export interface ResearchTrackStartedEvent { trackId: string; planetId: string; }
export interface TerraformChoiceEvent { planetId: string; choiceId: string; }
export interface TerraformPhaseEvent { planetId: string; phase: number; }
export interface BioPhaseEvent { planetId: string; phaseId: string; }
export interface ForkPresentedEvent { planetId: string; techId: string; }
export interface ResearchHubFocusRequestEvent { nodeId?: string; }

export interface PlanetTransitEvent {
  planetId: string;
  missionId: string;
  departureYear: number;
  arrivalYear: number;
}

export interface PlanetUnlockEvent { planetId: string; unlockedYear: number; }

export interface LockedPlanetSelectedEvent {
  planetId: string;
  status: PlanetUnlockStatus;
  arrivalYear?: number;
}

interface ColonizationTransitionEvent {
  readonly transitionId: string;
  readonly planetId: ColonizationPlanetId;
}

export interface SettlersAvailableEvent extends ColonizationTransitionEvent {
  readonly kind: 'settlers_available';
  readonly amount: number;
  readonly availableSettlers: number;
  readonly grantYear: number;
}

export interface SettlersArrivedEvent extends ColonizationTransitionEvent {
  readonly kind: 'settlers_arrived';
  readonly amount: number;
  readonly settlementId: string;
  readonly settlementName: string;
  readonly arrivalYear: number;
}

export interface DevelopmentThresholdReachedEvent extends ColonizationTransitionEvent {
  readonly kind: 'development_threshold';
  readonly settlementId: string;
  readonly settlementName: string;
  readonly stage: SettlementDevelopmentStage;
}

export interface AdjacentRegionAvailableEvent extends ColonizationTransitionEvent {
  readonly kind: 'adjacent_region';
  readonly regionId: string;
  readonly regionName: string;
}

export interface RegionalProjectionChangedEvent extends ColonizationTransitionEvent {
  readonly kind: 'regional_projection';
  readonly regionId: string;
  readonly regionName: string;
  readonly previousPhaseId: string;
  readonly currentPhaseId: string;
}

export interface ColonizationHistoryMilestoneEvent extends ColonizationTransitionEvent {
  readonly kind: 'colonization_history';
  readonly historyKind: Exclude<ColonizationHistoryKind, 'settlement_founded'>;
  readonly settlementId: string;
  readonly settlementName: string;
  readonly year: number;
  readonly templateId: string;
  readonly notificationTitle: string;
  readonly cultureEventId: string | null;
}

export type ColonizationSimulationEvent = SettlersAvailableEvent | SettlersArrivedEvent
  | DevelopmentThresholdReachedEvent | AdjacentRegionAvailableEvent
  | RegionalProjectionChangedEvent | ColonizationHistoryMilestoneEvent;
