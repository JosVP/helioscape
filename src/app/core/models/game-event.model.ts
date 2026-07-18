import type { PlanetUnlockStatus } from './game-state.model';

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
