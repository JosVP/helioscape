import type { WritableSignal } from '@angular/core';
import type {
  ActiveResearchTrack, BioPhaseState, ColonizationState, CultureEventEntry, CultureEventHistoryEntry,
  EuropaImpactMissionState, EuropaState, GameSpeed, JovianExportNetworkState, JovianExportSourceId,
  MercuryComponentDelivery, MercuryDestinationId, MercuryMinerState, MercuryQueueEntry,
  MercurySlotStatus, PendingFork,
  PlacedBuilding, PlanetBioComposerState, PlanetBioState, PlanetState,
  PlanetTerraformingState, PlanetUnlockState, ResearchArcLogEntry, ResourceStore,
} from '@app/core/models';

export interface GameStateSignals {
  timelineRevision: WritableSignal<number>;
  timelineOriginYear: WritableSignal<number>;
  gameYear: WritableSignal<number>;
  gameSpeed: WritableSignal<GameSpeed>;
  simulationMonthOfYear: WritableSignal<number>;
  simulationMonthProgress: WritableSignal<number>;
  pendingSimulationMonths: WritableSignal<number>;
  isPaused: WritableSignal<boolean>;
  interactionLocked: WritableSignal<boolean>;
  isFirstPlaythrough: WritableSignal<boolean>;
  currentSaveSlot: WritableSignal<number>;
  planets: WritableSignal<Record<string, PlanetState>>;
  completedTechs: WritableSignal<string[]>;
  completedResearchYears: WritableSignal<Record<string, number>>;
  activeResearch: WritableSignal<ActiveResearchTrack[]>;
  arcLog: WritableSignal<Record<string, ResearchArcLogEntry[]>>;
  pendingFork: WritableSignal<PendingFork | null>;
  planetUnlocks: WritableSignal<Record<string, PlanetUnlockState>>;
  mercuryResources: WritableSignal<ResourceStore>;
  mercuryReplenishmentTargets: WritableSignal<ResourceStore>;
  mercuryBuildings: WritableSignal<PlacedBuilding[]>;
  mercuryBuildQueue: WritableSignal<MercuryQueueEntry[]>;
  mercuryComponentDeliveries: WritableSignal<MercuryComponentDelivery[]>;
  europaImpactMission: WritableSignal<EuropaImpactMissionState>;
  jovianExportNetworks: WritableSignal<Record<JovianExportSourceId, JovianExportNetworkState>>;
  venusNitrogenExportActivationYear: WritableSignal<number | null>;
  dysonPanelCount: WritableSignal<number>;
  dysonPanelsAwaitingLaunch: WritableSignal<number>;
  dysonPanelTier: WritableSignal<'basic' | 'mid' | 'hardened'>;
  dysonCoveragePercent: WritableSignal<number>;
  dysonEnergyWatts: WritableSignal<number>;
  kardashevLevel: WritableSignal<number>;
  completedMilestones: WritableSignal<string[]>;
  naturalistCount: WritableSignal<number>;
  architectCount: WritableSignal<number>;
  colonistBonuses: WritableSignal<{ denseLiving: boolean; openEnvironment: boolean }>;
  earthFlags: WritableSignal<Record<string, boolean>>;
  cultureEventQueue: WritableSignal<CultureEventEntry[]>;
  cultureEventHistory: WritableSignal<CultureEventHistoryEntry[]>;
  bioPhases: WritableSignal<Record<string, PlanetBioState>>;
  bioComposer: WritableSignal<Record<string, PlanetBioComposerState>>;
  europaState: WritableSignal<EuropaState>;
  terraforming: WritableSignal<Record<string, PlanetTerraformingState>>;
  colonization: WritableSignal<ColonizationState>;
  mercurySelectedZone: WritableSignal<string | null>;
  mercurySelectedDestination: WritableSignal<MercuryDestinationId | null>;
  mercuryMiners: WritableSignal<MercuryMinerState>;
  mercurySlotStates: WritableSignal<Record<string, MercurySlotStatus>>;
  resourceReservations: WritableSignal<ResourceStore>;
  mercuryPurchasedUpgrades: WritableSignal<string[]>;
  mercuryBuildingOverdriveTiers: WritableSignal<Record<string, 1 | 2>>;
  mercuryStartingBuildStep: WritableSignal<number>;
  mercuryStartingBuildComplete: WritableSignal<boolean>;
}

export type { BioPhaseState };
