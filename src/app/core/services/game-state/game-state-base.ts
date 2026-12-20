import { signal } from '@angular/core';
import type {
  ActiveResearchTrack, ColonizationState, CultureEventEntry, CultureEventHistoryEntry,
  EuropaImpactMissionState, EuropaState, GameSpeed, JovianExportNetworkState, JovianExportSourceId,
  MercuryComponentDelivery, MercuryDestinationId,
  MercuryMinerState, MercuryQueueEntry, MercurySlotStatus, PendingFork, PlacedBuilding,
  PlanetBioComposerState, PlanetBioState, PlanetState, PlanetTerraformingState, PlanetUnlockState,
  ResearchArcLogEntry, ResourceStore,
} from '@app/core/models';
import { createInitialEuropaImpactMission, createInitialJovianExportNetworks } from '@app/core/models';
import { INITIAL_EUROPA, INITIAL_MINERS, INITIAL_RESERVATIONS, INITIAL_RESOURCES,
  INITIAL_DYSON_REPLENISHMENT_TARGETS, INITIAL_YEAR } from './game-state.defaults';
import type { GameStateSignals } from './game-state-signals';

/** Writable root state only. Timeline identity never enters the save schema. */
export abstract class GameStateBase {
  protected readonly _timelineRevision = signal(0);
  protected readonly _timelineOriginYear = signal(INITIAL_YEAR);
  readonly timelineRevision = this._timelineRevision.asReadonly();
  readonly timelineOriginYear = this._timelineOriginYear.asReadonly();
  protected readonly _gameYear = signal<number>(INITIAL_YEAR);
  protected readonly _gameSpeed = signal<GameSpeed>(1);
  protected readonly _simulationMonthOfYear = signal<number>(0);
  protected readonly _simulationMonthProgress = signal<number>(0);
  protected readonly _pendingSimulationMonths = signal<number>(0);
  protected readonly _isPaused = signal<boolean>(false);
  protected readonly _interactionLocked = signal<boolean>(false);
  protected readonly _isFirstPlaythrough = signal<boolean>(true);
  protected readonly _currentSaveSlot = signal<number>(0);
  protected readonly _planets = signal<Record<string, PlanetState>>({});
  protected readonly _completedTechs = signal<string[]>([]);
  protected readonly _completedResearchYears = signal<Record<string, number>>({});
  protected readonly _activeResearch = signal<ActiveResearchTrack[]>([]);
  protected readonly _arcLog = signal<Record<string, ResearchArcLogEntry[]>>({});
  protected readonly _pendingFork = signal<PendingFork | null>(null);
  protected readonly _planetUnlocks = signal<Record<string, PlanetUnlockState>>({});
  protected readonly _mercuryResources = signal<ResourceStore>({ ...INITIAL_RESOURCES });
  protected readonly _mercuryReplenishmentTargets =
    signal<ResourceStore>({ ...INITIAL_DYSON_REPLENISHMENT_TARGETS });
  protected readonly _mercuryBuildings = signal<PlacedBuilding[]>([]);
  protected readonly _mercuryBuildQueue = signal<MercuryQueueEntry[]>([]);
  protected readonly _mercuryComponentDeliveries = signal<MercuryComponentDelivery[]>([]);
  protected readonly _europaImpactMission = signal<EuropaImpactMissionState>(
    createInitialEuropaImpactMission());
  protected readonly _jovianExportNetworks = signal<Record<JovianExportSourceId, JovianExportNetworkState>>(
    createInitialJovianExportNetworks());
  protected readonly _venusNitrogenExportActivationYear = signal<number | null>(null);
  protected readonly _dysonPanelCount = signal<number>(0);
  protected readonly _dysonPanelsAwaitingLaunch = signal<number>(0);
  protected readonly _dysonPanelTier = signal<'basic' | 'mid' | 'hardened'>('basic');
  protected readonly _dysonCoveragePercent = signal<number>(0);
  protected readonly _dysonEnergyWatts = signal<number>(0);
  protected readonly _kardashevLevel = signal<number>(0);
  protected readonly _completedMilestones = signal<string[]>([]);
  protected readonly _naturalistCount = signal<number>(0);
  protected readonly _architectCount = signal<number>(0);
  protected readonly _colonistBonuses = signal<{ denseLiving: boolean; openEnvironment: boolean }>({
    denseLiving: false, openEnvironment: false,
  });
  protected readonly _earthFlags = signal<Record<string, boolean>>({});
  protected readonly _cultureEventQueue = signal<CultureEventEntry[]>([]);
  protected readonly _cultureEventHistory = signal<CultureEventHistoryEntry[]>([]);
  protected readonly _bioPhases = signal<Record<string, PlanetBioState>>({});
  protected readonly _bioComposer = signal<Record<string, PlanetBioComposerState>>({});
  protected readonly _europaState = signal<EuropaState>({ ...INITIAL_EUROPA });
  protected readonly _terraforming = signal<Record<string, PlanetTerraformingState>>({});
  protected readonly _colonization = signal<ColonizationState>({} as ColonizationState);
  protected readonly _mercurySelectedZone = signal<string | null>(null);
  protected readonly _mercurySelectedDestination = signal<MercuryDestinationId | null>(null);
  protected readonly _mercuryMiners = signal<MercuryMinerState>({ ...INITIAL_MINERS, assignments: {} });
  protected readonly _mercurySlotStates = signal<Record<string, MercurySlotStatus>>({});
  protected readonly _resourceReservations = signal<ResourceStore>({ ...INITIAL_RESERVATIONS });
  protected readonly _mercuryPurchasedUpgrades = signal<string[]>([]);
  protected readonly _mercuryBuildingOverdriveTiers = signal<Record<string, 1 | 2>>({});
  protected readonly _mercuryStartingBuildStep = signal<number>(0);
  protected readonly _mercuryStartingBuildComplete = signal<boolean>(false);

  protected readonly stateSignals: GameStateSignals = {
    timelineRevision: this._timelineRevision, timelineOriginYear: this._timelineOriginYear,
    gameYear: this._gameYear, gameSpeed: this._gameSpeed,
    simulationMonthOfYear: this._simulationMonthOfYear,
    simulationMonthProgress: this._simulationMonthProgress,
    pendingSimulationMonths: this._pendingSimulationMonths, isPaused: this._isPaused,
    interactionLocked: this._interactionLocked, isFirstPlaythrough: this._isFirstPlaythrough,
    currentSaveSlot: this._currentSaveSlot, planets: this._planets,
    completedTechs: this._completedTechs, completedResearchYears: this._completedResearchYears,
    activeResearch: this._activeResearch, arcLog: this._arcLog, pendingFork: this._pendingFork,
    planetUnlocks: this._planetUnlocks, mercuryResources: this._mercuryResources,
    mercuryReplenishmentTargets: this._mercuryReplenishmentTargets,
    mercuryBuildings: this._mercuryBuildings, mercuryBuildQueue: this._mercuryBuildQueue,
    mercuryComponentDeliveries: this._mercuryComponentDeliveries,
    europaImpactMission: this._europaImpactMission,
    jovianExportNetworks: this._jovianExportNetworks,
    venusNitrogenExportActivationYear: this._venusNitrogenExportActivationYear,
    dysonPanelCount: this._dysonPanelCount, dysonPanelsAwaitingLaunch: this._dysonPanelsAwaitingLaunch,
    dysonPanelTier: this._dysonPanelTier,
    dysonCoveragePercent: this._dysonCoveragePercent, dysonEnergyWatts: this._dysonEnergyWatts,
    kardashevLevel: this._kardashevLevel, completedMilestones: this._completedMilestones,
    naturalistCount: this._naturalistCount, architectCount: this._architectCount,
    colonistBonuses: this._colonistBonuses, earthFlags: this._earthFlags,
    cultureEventQueue: this._cultureEventQueue, cultureEventHistory: this._cultureEventHistory,
    bioPhases: this._bioPhases, bioComposer: this._bioComposer, europaState: this._europaState,
    terraforming: this._terraforming, mercurySelectedZone: this._mercurySelectedZone,
    colonization: this._colonization,
    mercurySelectedDestination: this._mercurySelectedDestination,
    mercuryMiners: this._mercuryMiners, mercurySlotStates: this._mercurySlotStates,
    resourceReservations: this._resourceReservations,
    mercuryPurchasedUpgrades: this._mercuryPurchasedUpgrades,
    mercuryBuildingOverdriveTiers: this._mercuryBuildingOverdriveTiers,
    mercuryStartingBuildStep: this._mercuryStartingBuildStep,
    mercuryStartingBuildComplete: this._mercuryStartingBuildComplete,
  };
}