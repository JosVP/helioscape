import { Injectable, computed, effect, inject, untracked } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  BASE_DYSON_PANELS_PER_YEAR,
  DYSON_CME_CHANCE_PER_YEAR,
  DYSON_CME_DAMAGE_FRACTION,
  DYSON_COVERAGE_MILESTONES,
  DYSON_ENERGY_PER_PANEL,
  DYSON_UPGRADE_COST_HARDENED,
  DYSON_UPGRADE_COST_MID,
  ORE_PER_DYSON_PANEL,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
} from './dyson.config';

@Injectable({ providedIn: 'root' })
export class DysonService {
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly data = inject(DataService);

  readonly hasOperationalMassDriver = computed(() =>
    this.gameState.mercuryBuildings().some(
      (building) => building.buildingId === 'mass_driver' && building.status === 'operational'
    )
  );
  readonly dysonProductionPaused = computed(() =>
    this.gameState.mercuryBuildQueue().length > 0
      || this.gameState.mercuryBuildings().some((building) => building.status === 'building')
  );
  readonly dysonProductionActive = computed(() =>
    this.hasOperationalMassDriver() && !this.dysonProductionPaused()
  );
  readonly dysonPanelsPerYear = computed(() => {
    const buildingBonus = this.gameState.mercuryBuildings()
      .filter((building) => building.status === 'operational')
      .reduce((sum, building) => {
        const definition = this.data.getMercuryBuilding(building.buildingId);
        return sum + (definition?.effects
          .filter((effect) => effect.type === 'dyson_panels_per_year')
          .reduce((effectSum, effect) => effectSum + (effect.amount ?? 0), 0) ?? 0);
      }, 0);
    return (BASE_DYSON_PANELS_PER_YEAR + buildingBonus)
      * this.gameState.effectiveDysonMultiplier();
  });
  readonly dysonQueuePaused = this.dysonProductionPaused;

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }

  processYear(_year: number): void {
    if (!this.dysonProductionActive()) return;
    const currentPanels = this.gameState.dysonPanelCount();
    const tier = this.gameState.dysonPanelTier();
    const resources = this.gameState.mercuryResources();
    let panelsToAdd = Math.max(0, Math.floor(this.dysonPanelsPerYear()));

    if (resources.commonOre < panelsToAdd * ORE_PER_DYSON_PANEL) {
      panelsToAdd = Math.floor(resources.commonOre / ORE_PER_DYSON_PANEL);
    }
    if (panelsToAdd > 0) {
      this.gameState.updateMercuryResources({
        commonOre: -(panelsToAdd * ORE_PER_DYSON_PANEL),
      });
    }

    const cmeLoss = tier === 'basic' && Math.random() < DYSON_CME_CHANCE_PER_YEAR
      ? Math.round(currentPanels * DYSON_CME_DAMAGE_FRACTION)
      : 0;
    const newCount = Math.min(
      Math.max(0, currentPanels + panelsToAdd - cmeLoss),
      TOTAL_PANELS_FOR_FULL_COVERAGE,
    );
    const newCoverage = (newCount / TOTAL_PANELS_FOR_FULL_COVERAGE) * 100;
    const newWatts = newCount * DYSON_ENERGY_PER_PANEL[tier];

    this.gameState.setDysonState(newCount, newCoverage, newWatts);
    this.eventBus.dysonEnergyUpdated$.next(newWatts);
    this.emitNewMilestones(newCoverage);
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
    const newWatts = panels * DYSON_ENERGY_PER_PANEL[tier];
    this.gameState.setDysonState(panels, coverage, newWatts);
    this.eventBus.dysonEnergyUpdated$.next(newWatts);
  }

  private emitNewMilestones(coverage: number): void {
    const completed = this.gameState.completedMilestones();
    for (const { percent, milestoneId } of DYSON_COVERAGE_MILESTONES) {
      if (coverage < percent || completed.includes(milestoneId)) continue;
      this.gameState.completeMilestone(milestoneId);
      this.eventBus.milestoneReached$.next(milestoneId);
    }
  }
}
