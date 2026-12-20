import { Injectable, computed, inject } from '@angular/core';
import type { PlacedBuilding, ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';
import { settleDysonAnnualFunding } from '../services/game-state/dyson-annual-funding.reducer';
import { buildDysonAllocationSnapshot } from '../services/game-state/dyson-state.selectors';
import {
  DYSON_CME_CHANCE_PER_YEAR,
  DYSON_CME_DAMAGE_FRACTION,
  DYSON_COVERAGE_MILESTONES,
  DYSON_UPGRADE_COST_HARDENED,
  DYSON_UPGRADE_COST_MID,
} from './dyson.config';

@Injectable({ providedIn: 'root' })
export class DysonService {
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly data = inject(DataService);
  private readonly audio = inject(AudioService);
  private readonly debug = inject(DebugService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);
  readonly replenishmentTargets = this.gameState.mercuryReplenishmentTargets;
  readonly replenishmentTargetMinimums = computed(() =>
    this.data.getColonizationContractDefinitions().dysonFunding.replenishmentTargets);

  readonly operationalMassDriverCount = computed(() => {
    const count = this.gameState.mercuryBuildings().filter(
      (building) => building.buildingId === 'mass_driver' && building.status === 'operational',
    ).length;
    return this.debug.mercuryBaseAvailable() ? Math.max(1, count) : count;
  });
  readonly hasOperationalMassDriver = computed(() => this.operationalMassDriverCount() > 0);
  readonly dysonProductionPaused = computed(() =>
    this.gameState.mercuryBuildQueue().length > 0
      || this.gameState.mercuryBuildings().some((building) => building.status === 'building')
  );
  readonly dysonPanelsPerYear = computed(() => {
    const buildings = this.gameState.mercuryBuildings();
    const buildingBonus = buildings
      .filter((building) => building.status === 'operational')
      .reduce((sum, building) => {
        const definition = this.data.getMercuryBuilding(building.buildingId);
        const tier = this.gameState.mercuryBuildingOverdriveTiers()[building.id];
        const overdriveMultiplier = tier
          ? this.data.getMercuryOverdriveTier(tier)?.outputMultiplier ?? 1 : 1;
        const output = definition?.effects
          .filter((effect) => effect.type === 'dyson_panels_per_year')
          .reduce((effectSum, effect) => effectSum + (effect.amount ?? 0), 0) ?? 0;
        return sum + output * overdriveMultiplier;
      }, 0) + this.virtualBuildingEffect(buildings, 'factory', 'dyson_panels_per_year');
    return buildingBonus * this.gameState.effectiveDysonMultiplier();
  });
  readonly dysonLaunchCapacityPerYear = computed(() => {
    const buildings = this.gameState.mercuryBuildings();
    return buildings
      .filter((building) => building.status === 'operational')
      .reduce((sum, building) => {
        const definition = this.data.getMercuryBuilding(building.buildingId);
        return sum + (definition?.effects
          .filter((effect) => effect.type === 'dyson_launch_capacity_per_year')
          .reduce((effectSum, effect) => effectSum + (effect.amount ?? 0), 0) ?? 0);
        }, 0) + this.virtualBuildingEffect(buildings, 'mass_driver', 'dyson_launch_capacity_per_year');
      });
  readonly hasOperationalPanelFactory = computed(() => this.dysonPanelsPerYear() > 0);
  readonly dysonProductionActive = computed(() =>
    this.hasOperationalMassDriver()
      && this.hasOperationalPanelFactory()
      && !this.dysonProductionPaused()
  );
  readonly dysonPanelsLaunchedPerYear = computed(() => {
    if (!this.dysonProductionActive()) return 0;
    const currentPanels = this.gameState.dysonPanelCount();
    const preview = settleDysonAnnualFunding({
      requestedPanelCount: Math.max(0, Math.floor(this.dysonPanelsPerYear())),
      launchCapacity: Math.max(0, Math.floor(this.dysonLaunchCapacityPerYear())),
      cmeLoss: 0,
      currentPanelCount: currentPanels,
      currentBacklog: this.gameState.dysonPanelsAwaitingLaunch(),
      requiredAllocatedPanels: buildDysonAllocationSnapshot(
        currentPanels, this.gameState.terraforming(),
      ).requiredAllocatedPanels,
      tier: this.gameState.dysonPanelTier(),
      resources: this.gameState.mercuryResources(),
      availableResources: this.gameState.mercuryAvailableResources(),
      replenishmentTargets: this.gameState.mercuryReplenishmentTargets(),
      tuning: this.data.getColonizationContractDefinitions().dysonFunding,
    });
    if (preview.status !== 'ready') throw new Error('Dyson panel funding preview rejected');
    return preview.result.panelCount - currentPanels;
  });
  readonly isLaunchBottlenecked = computed(() =>
    this.gameState.dysonPanelsAwaitingLaunch() > 0
      || (this.dysonPanelsLaunchedPerYear() > 0
        && this.dysonPanelsPerYear() > this.dysonLaunchCapacityPerYear()),
  );
  readonly dysonLaunchUtilization = computed(() => {
    const capacity = this.dysonLaunchCapacityPerYear();
    return capacity > 0 ? this.dysonPanelsLaunchedPerYear() / capacity : 0;
  });
  readonly dysonQueuePaused = this.dysonProductionPaused;

  constructor() {
    this.coordinator.registerYearProcessor({
      id: 'dyson-production',
      order: SimulationYearOrder.DysonProduction,
      processYear: (year) => this.processYear(year),
    });
  }

  processYear(year: number): void {
    if (!this.dysonProductionActive()) return;
    const currentPanels = this.gameState.dysonPanelCount();
    const tier = this.gameState.dysonPanelTier();
    const cmeLoss = tier === 'basic' && Math.random() < DYSON_CME_CHANCE_PER_YEAR
      ? Math.round(currentPanels * DYSON_CME_DAMAGE_FRACTION)
      : 0;
    const result = this.gameState.commitDysonAnnualFunding({
      requestedPanelCount: Math.max(0, Math.floor(this.dysonPanelsPerYear())),
      launchCapacity: Math.max(0, Math.floor(this.dysonLaunchCapacityPerYear())),
      cmeLoss,
    }, year);
    if (cmeLoss > 0 && this.audio.isInitialised()) this.audio.playSfx('cme_impact');
    this.eventBus.dysonEnergyUpdated$.next(result.energyWatts);
    this.emitNewMilestones(this.gameState.dysonCoveragePercent());
  }

  upgradeTier(tier: 'mid' | 'hardened'): void {
    if (!this.commandBoundary.synchronize()) return;
    const currentTier = this.gameState.dysonPanelTier();
    const expectedFrom = tier === 'mid' ? 'basic' : 'mid';
    if (currentTier !== expectedFrom) return;

    const cost = tier === 'mid' ? DYSON_UPGRADE_COST_MID : DYSON_UPGRADE_COST_HARDENED;
    const resources = this.gameState.mercuryAvailableResources();
    const keys = Object.keys(cost) as (keyof ResourceStore)[];
    if (keys.some((key) => resources[key] < cost[key])) return;

    const delta: Partial<ResourceStore> = {};
    for (const key of keys) {
      if (cost[key] > 0) delta[key] = -cost[key];
    }

    this.gameState.updateMercuryResources(delta);
    this.gameState.setDysonPanelTier(tier);

    const panels = this.gameState.dysonPanelCount();
    const coverage = this.gameState.dysonCoveragePercent();
    const backlog = this.gameState.dysonPanelsAwaitingLaunch();
    const newWatts = this.gameState.dysonEnergyWatts();
    this.gameState.setDysonState(panels, coverage, newWatts, backlog);
    this.eventBus.dysonEnergyUpdated$.next(newWatts);
    if (this.audio.isInitialised()) this.audio.playSfx('dyson_tier_complete');
  }

  setReplenishmentTarget(resource: keyof ResourceStore, target: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    return this.gameState.setMercuryReplenishmentTarget(resource, target);
  }

  private emitNewMilestones(coverage: number): void {
    const completed = this.gameState.completedMilestones();
    for (const { percent, milestoneId } of DYSON_COVERAGE_MILESTONES) {
      if (coverage < percent || completed.includes(milestoneId)) continue;
      this.gameState.completeMilestone(milestoneId);
      this.eventBus.milestoneReached$.next(milestoneId);
    }
  }

  private virtualBuildingEffect(
    buildings: readonly PlacedBuilding[],
    buildingId: 'factory' | 'mass_driver',
    effectType: 'dyson_panels_per_year' | 'dyson_launch_capacity_per_year',
  ): number {
    const hasOperationalBuilding = buildings.some(
      (building) => building.buildingId === buildingId && building.status === 'operational',
    );
    if (!this.debug.mercuryBaseAvailable() || hasOperationalBuilding) return 0;
    return this.data.getMercuryBuilding(buildingId)?.effects
      .filter((effect) => effect.type === effectType)
      .reduce((sum, effect) => sum + (effect.amount ?? 0), 0) ?? 0;
  }
}
