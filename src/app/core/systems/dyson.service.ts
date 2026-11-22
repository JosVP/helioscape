import { Injectable, computed, inject } from '@angular/core';
import type { PlacedBuilding, ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { timelineYearEffect } from '@app/core/services/game-state/timeline-year-effect';
import {
  DYSON_CME_CHANCE_PER_YEAR,
  DYSON_CME_DAMAGE_FRACTION,
  DYSON_COVERAGE_MILESTONES,
  DYSON_ENERGY_PER_PANEL,
  DYSON_UPGRADE_COST_HARDENED,
  DYSON_UPGRADE_COST_MID,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
} from './dyson.config';

@Injectable({ providedIn: 'root' })
export class DysonService {
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly data = inject(DataService);
  private readonly audio = inject(AudioService);
  private readonly debug = inject(DebugService);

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
        return sum + (definition?.effects
          .filter((effect) => effect.type === 'dyson_panels_per_year')
          .reduce((effectSum, effect) => effectSum + (effect.amount ?? 0), 0) ?? 0);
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
    const panelsRemaining = Math.max(
      0,
      TOTAL_PANELS_FOR_FULL_COVERAGE - this.gameState.dysonPanelCount(),
    );
    const available = this.gameState.dysonPanelsAwaitingLaunch() + this.dysonPanelsPerYear();
    return Math.min(panelsRemaining, available, this.dysonLaunchCapacityPerYear());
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
    timelineYearEffect(this.gameState, year => this.processYear(year));
  }

  processYear(_year: number): void {
    if (!this.dysonProductionActive()) return;
    const currentPanels = this.gameState.dysonPanelCount();
    const currentBacklog = this.gameState.dysonPanelsAwaitingLaunch();
    const tier = this.gameState.dysonPanelTier();

    const cmeLoss = tier === 'basic' && Math.random() < DYSON_CME_CHANCE_PER_YEAR
      ? Math.round(currentPanels * DYSON_CME_DAMAGE_FRACTION)
      : 0;
    const survivingPanels = Math.max(0, currentPanels - cmeLoss);
    const panelsNeeded = Math.max(
      0,
      TOTAL_PANELS_FOR_FULL_COVERAGE - survivingPanels - currentBacklog,
    );
    const panelsProduced = Math.min(
      panelsNeeded,
      Math.max(0, Math.floor(this.dysonPanelsPerYear())),
    );
    const panelsAvailable = currentBacklog + panelsProduced;
    const panelsLaunched = Math.min(
      panelsAvailable,
      Math.max(0, Math.floor(this.dysonLaunchCapacityPerYear())),
      TOTAL_PANELS_FOR_FULL_COVERAGE - survivingPanels,
    );
    const newCount = survivingPanels + panelsLaunched;
    const newBacklog = newCount >= TOTAL_PANELS_FOR_FULL_COVERAGE
      ? 0 : panelsAvailable - panelsLaunched;
    const newCoverage = (newCount / TOTAL_PANELS_FOR_FULL_COVERAGE) * 100;
    const newWatts = newCount * DYSON_ENERGY_PER_PANEL[tier];

    this.gameState.setDysonState(newCount, newCoverage, newWatts, newBacklog);
    if (cmeLoss > 0 && this.audio.isInitialised()) this.audio.playSfx('cme_impact');
    this.eventBus.dysonEnergyUpdated$.next(newWatts);
    this.emitNewMilestones(this.gameState.dysonCoveragePercent());
  }

  upgradeTier(tier: 'mid' | 'hardened'): void {
    const currentTier = this.gameState.dysonPanelTier();
    const expectedFrom = tier === 'mid' ? 'basic' : 'mid';
    if (currentTier !== expectedFrom) return;

    const cost = tier === 'mid' ? DYSON_UPGRADE_COST_MID : DYSON_UPGRADE_COST_HARDENED;
    const resources = this.gameState.mercuryResources();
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
    const newWatts = panels * DYSON_ENERGY_PER_PANEL[tier];
    this.gameState.setDysonState(panels, coverage, newWatts, backlog);
    this.eventBus.dysonEnergyUpdated$.next(newWatts);
    if (this.audio.isInitialised()) this.audio.playSfx('dyson_tier_complete');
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
