import { computed } from '@angular/core';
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
import { GameStateBase } from './game-state-base';
import { DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE } from '@app/core/systems/dyson.config';
import { buildDysonAllocationSnapshot } from './dyson-state.selectors';
import {
  computeMercuryResourceRates,
  buildMercuryUpgradeMultipliers,
  subtractResourceReservations,
} from './mercury-state.selectors';
import { buildOccupiedResearchSlotIds, buildVisibleResearchSlots } from './research-state.selectors';
export abstract class GameStateStore extends GameStateBase {

  readonly gameYear: Signal<number> = this._gameYear.asReadonly();
  readonly gameSpeed: Signal<GameSpeed> = this._gameSpeed.asReadonly();
  readonly simulationMonthOfYear: Signal<number> = this._simulationMonthOfYear.asReadonly();
  readonly simulationMonthProgress: Signal<number> = this._simulationMonthProgress.asReadonly();
  readonly pendingSimulationMonths: Signal<number> = this._pendingSimulationMonths.asReadonly();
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
  readonly mercuryReplenishmentTargets: Signal<ResourceStore> =
    this._mercuryReplenishmentTargets.asReadonly();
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
  readonly mercuryBuildingOverdriveTiers: Signal<Record<string, 1 | 2>> =
    this._mercuryBuildingOverdriveTiers.asReadonly();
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
    subtractResourceReservations(
      subtractResourceReservations(this._mercuryResources(), this._resourceReservations()),
      this._colonization().earthSettlerPool.allocations.reduce((sum, allocation) => ({
        commonOre: sum.commonOre + allocation.reservedCost.commonOre,
        rareMetals: sum.rareMetals + allocation.reservedCost.rareMetals,
        polarVolatiles: sum.polarVolatiles + allocation.reservedCost.polarVolatiles,
      }), { commonOre: 0, rareMetals: 0, polarVolatiles: 0 })));
  readonly mercuryUpgradeMultipliers = computed<Record<string, number>>(() =>
    buildMercuryUpgradeMultipliers(this._mercuryPurchasedUpgrades(), this.data));
  readonly mercuryResourceRates = computed<ResourceStore>(() =>
    computeMercuryResourceRates(
      this._mercuryBuildings(),
      this._mercuryMiners(),
      this.mercuryUpgradeMultipliers(),
      this._mercuryBuildingOverdriveTiers(),
      this.data,
    ));
  readonly mercuryFabricationSpeedMultiplier = computed<number>(() => {
    const factories = this._mercuryBuildings().filter(building =>
      building.buildingId === 'factory' && building.status === 'operational');
    if (factories.length === 0) return 1;
    const buildingTiers = this._mercuryBuildingOverdriveTiers();
    const averageMultiplier = factories.reduce((sum, building) => {
      const tier = buildingTiers[building.id];
      return sum + (tier ? this.data.getMercuryOverdriveTier(tier)?.outputMultiplier ?? 1 : 1);
    }, 0) / factories.length;
    return Math.sqrt(factories.length) * averageMultiplier;
  });
  readonly effectiveDysonMultiplier = computed<number>(() =>
    this.mercuryUpgradeMultipliers()['dyson_multiplier'] ?? 1);

  protected constructor(protected readonly data: DataService) { super(); }
}
