import { computed, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import type {
  ActiveResearchTrack,
  ColonizationState,
  CultureEventEntry,
  CultureEventHistoryEntry,
  EuropaImpactMissionState,
  EuropaState,
  GameSpeed,
  JovianExportNetworkState,
  JovianExportSourceId,
  MercuryComponentDelivery,
  MercuryDestinationId,
  MercuryMinerState,
  MercuryQueueEntry,
  MercurySlotStatus,
  PendingFork,
  PlacedBuilding,
  PlanetBioComposerState,
  PlanetBioState,
  PlanetState,
  PlanetTerraformingState,
  PlanetUnlockState,
  ResearchArcLogEntry,
  ResearchSlot,
  ResourceStore,
} from '@app/core/models';
import type { DataService } from '../data.service';
import {
  INITIAL_EUROPA,
  INITIAL_MINERS,
  INITIAL_RESERVATIONS,
  INITIAL_RESOURCES,
  INITIAL_YEAR,
} from './game-state.defaults';
import type { GameStateSignals } from './game-state-signals';
import { DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE } from '@app/core/systems/dyson.config';
import { buildDysonAllocationSnapshot } from './dyson-state.selectors';
import {
  computeMercuryResourceRates,
  buildMercuryUpgradeMultipliers,
  subtractResourceReservations,
} from './mercury-state.selectors';
import { buildOccupiedResearchSlotIds, buildVisibleResearchSlots } from './research-state.selectors';
import { createInitialEuropaImpactMission, createInitialJovianExportNetworks } from '@app/core/models';

export abstract class GameStateStore {
  protected readonly _gameYear = signal<number>(INITIAL_YEAR);
  protected readonly _gameSpeed = signal<GameSpeed>(1);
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
    denseLiving: false,
    openEnvironment: false,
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
  protected readonly _mercuryOverdriveTier = signal<0 | 1 | 2>(0);
  protected readonly _mercuryStartingBuildStep = signal<number>(0);
  protected readonly _mercuryStartingBuildComplete = signal<boolean>(false);

  protected readonly stateSignals: GameStateSignals = {
    gameYear: this._gameYear, gameSpeed: this._gameSpeed, isPaused: this._isPaused,
    interactionLocked: this._interactionLocked, isFirstPlaythrough: this._isFirstPlaythrough,
    currentSaveSlot: this._currentSaveSlot, planets: this._planets,
    completedTechs: this._completedTechs, completedResearchYears: this._completedResearchYears,
    activeResearch: this._activeResearch, arcLog: this._arcLog, pendingFork: this._pendingFork,
    planetUnlocks: this._planetUnlocks, mercuryResources: this._mercuryResources,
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
    mercuryOverdriveTier: this._mercuryOverdriveTier,
    mercuryStartingBuildStep: this._mercuryStartingBuildStep,
    mercuryStartingBuildComplete: this._mercuryStartingBuildComplete,
  };

  readonly gameYear: Signal<number> = this._gameYear.asReadonly();
  readonly gameSpeed: Signal<GameSpeed> = this._gameSpeed.asReadonly();
  readonly isPaused: Signal<boolean> = this._isPaused.asReadonly();
  readonly isFirstPlaythrough: Signal<boolean> = this._isFirstPlaythrough.asReadonly();
  readonly currentSaveSlot: Signal<number> = this._currentSaveSlot.asReadonly();
  readonly planets: Signal<Record<string, PlanetState>> = this._planets.asReadonly();
  readonly completedTechs: Signal<string[]> = this._completedTechs.asReadonly();
  readonly completedResearchYears: Signal<Record<string, number>> = this._completedResearchYears.asReadonly();
  readonly activeResearch: Signal<ActiveResearchTrack[]> = this._activeResearch.asReadonly();
  readonly arcLog: Signal<Record<string, ResearchArcLogEntry[]>> = this._arcLog.asReadonly();
  readonly pendingFork: Signal<PendingFork | null> = this._pendingFork.asReadonly();
  readonly planetUnlocks: Signal<Record<string, PlanetUnlockState>> = this._planetUnlocks.asReadonly();
  readonly mercuryResources: Signal<ResourceStore> = this._mercuryResources.asReadonly();
  readonly mercuryBuildings: Signal<PlacedBuilding[]> = this._mercuryBuildings.asReadonly();
  readonly mercuryBuildQueue: Signal<MercuryQueueEntry[]> = this._mercuryBuildQueue.asReadonly();
  readonly mercuryComponentDeliveries: Signal<MercuryComponentDelivery[]> =
    this._mercuryComponentDeliveries.asReadonly();
  readonly europaImpactMission: Signal<EuropaImpactMissionState> = this._europaImpactMission.asReadonly();
  readonly jovianExportNetworks: Signal<Record<JovianExportSourceId, JovianExportNetworkState>> =
    this._jovianExportNetworks.asReadonly();
  readonly venusNitrogenExportActivationYear: Signal<number | null> =
    this._venusNitrogenExportActivationYear.asReadonly();
  readonly dysonPanelCount: Signal<number> = this._dysonPanelCount.asReadonly();
  readonly dysonPanelsAwaitingLaunch: Signal<number> = this._dysonPanelsAwaitingLaunch.asReadonly();
  readonly dysonPanelTier: Signal<'basic' | 'mid' | 'hardened'> = this._dysonPanelTier.asReadonly();
  readonly dysonCoveragePercent = computed<number>(() =>
    buildDysonAllocationSnapshot(this._dysonPanelCount(), this._terraforming()).growthPanels
      / TOTAL_PANELS_FOR_FULL_COVERAGE * 100);
  readonly dysonEnergyWatts = computed<number>(() =>
    buildDysonAllocationSnapshot(this._dysonPanelCount(), this._terraforming()).growthPanels
      * DYSON_ENERGY_PER_PANEL[this._dysonPanelTier()]);
  readonly kardashevLevel: Signal<number> = this._kardashevLevel.asReadonly();
  readonly completedMilestones: Signal<string[]> = this._completedMilestones.asReadonly();
  readonly naturalistCount: Signal<number> = this._naturalistCount.asReadonly();
  readonly architectCount: Signal<number> = this._architectCount.asReadonly();
  readonly colonistBonuses: Signal<{ denseLiving: boolean; openEnvironment: boolean }> =
    this._colonistBonuses.asReadonly();
  readonly earthFlags: Signal<Record<string, boolean>> = this._earthFlags.asReadonly();
  readonly cultureEventQueue: Signal<CultureEventEntry[]> = this._cultureEventQueue.asReadonly();
  readonly cultureEventHistory: Signal<CultureEventHistoryEntry[]> = this._cultureEventHistory.asReadonly();
  readonly bioPhases: Signal<Record<string, PlanetBioState>> = this._bioPhases.asReadonly();
  readonly bioComposer: Signal<Record<string, PlanetBioComposerState>> = this._bioComposer.asReadonly();
  readonly europaState: Signal<EuropaState> = this._europaState.asReadonly();
  readonly terraforming: Signal<Record<string, PlanetTerraformingState>> = this._terraforming.asReadonly();
  readonly colonization: Signal<ColonizationState> = this._colonization.asReadonly();
  readonly mercurySelectedZone: Signal<string | null> = this._mercurySelectedZone.asReadonly();
  readonly mercurySelectedDestination = this._mercurySelectedDestination.asReadonly();
  readonly mercuryMiners: Signal<MercuryMinerState> = this._mercuryMiners.asReadonly();
  readonly mercurySlotStates: Signal<Record<string, MercurySlotStatus>> = this._mercurySlotStates.asReadonly();
  readonly resourceReservations: Signal<ResourceStore> = this._resourceReservations.asReadonly();
  readonly mercuryPurchasedUpgrades: Signal<string[]> = this._mercuryPurchasedUpgrades.asReadonly();
  readonly mercuryOverdriveTier: Signal<0 | 1 | 2> = this._mercuryOverdriveTier.asReadonly();
  readonly mercuryStartingBuildStep: Signal<number> = this._mercuryStartingBuildStep.asReadonly();
  readonly mercuryStartingBuildComplete: Signal<boolean> = this._mercuryStartingBuildComplete.asReadonly();
  readonly visibleResearchSlots = computed<ResearchSlot[]>(() => buildVisibleResearchSlots(this._planets(), this.data));
  readonly occupiedResearchSlotIds = computed<Set<string>>(() =>
    buildOccupiedResearchSlotIds(this._activeResearch(), this.visibleResearchSlots()));
  readonly availableResearchSlots = computed<ResearchSlot[]>(() => {
    const occupied = this.occupiedResearchSlotIds();
    return this.visibleResearchSlots().filter((slot) => !occupied.has(slot.id));
  });
  readonly totalRpCapacity = computed<number>(() => this.visibleResearchSlots().length);
  readonly usedRpCapacity = computed<number>(() => this.occupiedResearchSlotIds().size);
  readonly interactionLocked: Signal<boolean> = this._interactionLocked.asReadonly();
  readonly mercuryAvailableResources = computed<ResourceStore>(() =>
    subtractResourceReservations(this._mercuryResources(), this._resourceReservations()));
  readonly mercuryUpgradeMultipliers = computed<Record<string, number>>(() =>
    buildMercuryUpgradeMultipliers(this._mercuryPurchasedUpgrades(), this.data));
  readonly mercuryResourceRates = computed<ResourceStore>(() =>
    computeMercuryResourceRates(
      this._mercuryBuildings(),
      this._mercuryMiners(),
      this.mercuryUpgradeMultipliers(),
      this.data,
    ));
  readonly effectiveDysonMultiplier = computed<number>(() => {
    const base = this.mercuryUpgradeMultipliers()['dyson_multiplier'] ?? 1;
    const tier = this._mercuryOverdriveTier();
    if (tier === 0) return base;
    const overdrive = this.data.getMercuryOverdriveTier(tier as 1 | 2);
    return base * (overdrive?.dysonMultiplier ?? 1);
  });

  protected constructor(protected readonly data: DataService) {}
}
