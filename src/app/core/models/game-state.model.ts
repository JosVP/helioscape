import type { PlanetBioComposerState } from './bio-phase.model';
import type { PlanetBioState } from './bio-state.model';
import type { CultureEventEntry, CultureEventHistoryEntry } from './culture-event.model';
import type { ColonizationState } from './colonization.model';
import type {
  MercuryMinerState,
  MercuryComponentDelivery,
  MercuryQueueEntry,
  MercurySlotStatus,
  PlacedBuilding,
  ResourceStore,
} from './mercury-state.model';
import type { MercuryDestinationId } from './mercury-destination.model';
import type { PlanetId, PlanetState } from './planet.model';
import type { ResearchArcLogEntry } from './research-track.model';
import type { ActiveResearchTrack } from './tech-tree.model';
import type { EuropaState, PlanetTerraformingState } from './terraforming-state.model';
import type {
  EuropaImpactMissionState, JovianExportNetworkState, JovianExportSourceId,
} from './jovian-moon-state.model';

export type GameSpeed = 1 | 4 | 10 | 25;

/** Complete persisted save-file shape. */
export interface SerializedGameState {
  saveTimestamp: number;
  gameYear: number;
  gameSpeed: GameSpeed;
  simulationMonthOfYear: number;
  simulationMonthProgress: number;
  pendingSimulationMonths: number;
  isPaused: boolean;
  isFirstPlaythrough: boolean;
  planets: Record<string, PlanetState>;
  completedTechs: string[];
  completedResearchYears: Record<string, number>;
  activeResearch: ActiveResearchTrack[];
  arcLog: Record<string, ResearchArcLogEntry[]>;
  pendingFork: PendingFork | null;
  planetUnlocks: Record<string, PlanetUnlockState>;
  mercuryResources: ResourceStore;
  mercuryReplenishmentTargets: ResourceStore;
  mercuryBuildings: PlacedBuilding[];
  mercuryBuildQueue: MercuryQueueEntry[];
  mercuryComponentDeliveries: MercuryComponentDelivery[];
  europaImpactMission: EuropaImpactMissionState;
  jovianExportNetworks: Record<JovianExportSourceId, JovianExportNetworkState>;
  venusNitrogenExportActivationYear: number | null;
  dysonPanelCount: number;
  dysonPanelsAwaitingLaunch: number;
  dysonPanelTier: 'basic' | 'mid' | 'hardened';
  dysonCoveragePercent: number;
  dysonEnergyWatts: number;
  kardashevLevel: number;
  completedMilestones: string[];
  naturalistCount: number;
  architectCount: number;
  colonistBonuses: ColonistBonuses;
  earthFlags: Record<string, boolean>;
  cultureEventQueue: CultureEventEntry[];
  cultureEventHistory: CultureEventHistoryEntry[];
  bioPhases: Record<string, PlanetBioState>;
  bioComposer: Record<string, PlanetBioComposerState>;
  europaState: EuropaState;
  terraforming: Record<string, PlanetTerraformingState>;
  colonization: ColonizationState;
  currentSaveSlot: number;
  mercurySelectedZone: string | null;
  mercurySelectedDestination: MercuryDestinationId | null;
  mercuryMiners: MercuryMinerState;
  mercurySlotStates: Record<string, MercurySlotStatus>;
  resourceReservations: ResourceStore;
  mercuryPurchasedUpgrades: string[];
  mercuryBuildingOverdriveTiers: Record<string, 1 | 2>;
  mercuryStartingBuildStep: number;
  mercuryStartingBuildComplete: boolean;
}

export interface ColonistBonuses {
  denseLiving: boolean;
  openEnvironment: boolean;
}

export interface PendingFork {
  techId: string;
  planetId: string;
  forkId: string;
}

export type PlanetUnlockStatus = 'locked' | 'mission_available' | 'in_transit' | 'unlocked';

export interface PlanetUnlockState {
  planetId: PlanetId;
  status: PlanetUnlockStatus;
  missionId?: string;
  committedYear?: number;
  transitStartYear?: number;
  arrivalYear?: number;
  unlockedYear?: number;
  firedFlags: string[];
}

export type { BioPhaseState, PlanetBioState } from './bio-state.model';
export type {
  MercuryMinerState,
  MercuryComponentDelivery,
  MercuryPath,
  MercuryPathSegment,
  MercuryQueueEntry,
  MercurySlotStatus,
  PlacedBuilding,
  ResourceStore,
} from './mercury-state.model';
export type {
  AsteroidDelivery,
  DysonShadeOrder,
  EuropaState,
  PendingPhaseEvent,
  PlanetTerraformingState,
  TerraformingActionDelivery,
} from './terraforming-state.model';
export type {
  BioPhaseEvent,
  ForkPresentedEvent,
  LockedPlanetSelectedEvent,
  PlanetTransitEvent,
  PlanetUnlockEvent,
  ResearchHubFocusRequestEvent,
  ResearchTrackStartedEvent,
  TechUnlockedEvent,
  TerraformChoiceEvent,
  TerraformPhaseEvent,
} from './game-event.model';
