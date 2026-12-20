import { Injectable, computed, inject } from '@angular/core';
import { buildDysonAllocationSnapshot } from '@app/core/services/game-state/dyson-state.selectors';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  DYSON_ENERGY_PER_PANEL,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
} from './dyson.config';
import type {
  DysonAllocationRow,
  DysonComposition,
  DysonMilestoneProjection,
  DysonPowerUsageRow,
} from './dyson-coverage.model';
import type { ResourceStore } from '@app/core/models';
import { DysonService } from './dyson.service';
import { VenusCloudSettlementService } from './colonization/venus-cloud-settlement.service';

const MILESTONES = [25, 50, 100] as const;

export function reallocationPctOfCurrentSwarm(
  panelsReallocated: number,
  currentTotalSwarmPanels: number,
): number {
  return currentTotalSwarmPanels > 0
    ? panelsReallocated / currentTotalSwarmPanels * 100
    : 0;
}

@Injectable({ providedIn: 'root' })
export class DysonCoverageService {
  private readonly gameState = inject(GameStateService);
  private readonly dyson = inject(DysonService);
  private readonly cloudSettlements = inject(VenusCloudSettlementService);
  private readonly allocation = computed(() => buildDysonAllocationSnapshot(
    this.gameState.dysonPanelCount(), this.gameState.terraforming(),
  ));
  readonly replenishmentTargets = this.dyson.replenishmentTargets;
  readonly replenishmentTargetMinimums = this.dyson.replenishmentTargetMinimums;

  setReplenishmentTarget(resource: keyof ResourceStore, target: number): boolean {
    return this.dyson.setReplenishmentTarget(resource, target);
  }

  readonly allocationRows = computed<DysonAllocationRow[]>(() => {
    const total = this.gameState.dysonPanelCount();
    const allocation = this.allocation();

    return [
      this.row('swarm_growth', 'Swarm growth', 'Coverage-contributing collectors', allocation.growthPanels,
        total, 'active'),
      this.row('venus_shade', 'Venus shade', 'Mandatory L1 cooling infrastructure', allocation.shadePanels,
        total, allocation.shadeBorrowed ? 'active' : allocation.shadeDedicated ? 'dedicated' : 'available'),
      this.row('venus_terminator_mirrors', 'Venus terminator mirrors', 'Path A optional day/night control',
        allocation.mirrorPanels, total, allocation.mirrorsBorrowed ? 'active' : allocation.mirrorsDedicated
          ? 'dedicated' : 'available'),
      this.row('stellar_engine', 'Stellar engine', 'Post-V1 allocation reserve', 0, total, 'reserved'),
    ];
  });

  readonly allocatedPanelCount = computed(() => this.allocationRows()
    .filter((row) => row.id !== 'swarm_growth')
    .reduce((sum, row) => sum + row.panelCount, 0));
  readonly requiredAllocatedPanelCount = computed(() => this.allocation().requiredAllocatedPanels);
  readonly coverageContributingPanelCount = computed(() =>
    Math.max(0, this.gameState.dysonPanelCount() - this.allocatedPanelCount()));
  readonly coveragePercent = computed(() =>
    Math.min(100, this.coverageContributingPanelCount() / TOTAL_PANELS_FOR_FULL_COVERAGE * 100));
  readonly totalOutputWatts = computed(() =>
    this.coverageContributingPanelCount()
      * DYSON_ENERGY_PER_PANEL[this.gameState.dysonPanelTier()]);
  readonly panelGrowthPerYear = this.dyson.dysonPanelsLaunchedPerYear;
  readonly milestoneProjections = computed<DysonMilestoneProjection[]>(() => {
    const total = this.gameState.dysonPanelCount();
    const allocated = this.requiredAllocatedPanelCount();
    const rate = this.panelGrowthPerYear();
    return MILESTONES.map((coveragePercent) => {
      if (this.coveragePercent() >= coveragePercent) return { coveragePercent, yearsRemaining: 0 };
      if (rate <= 0) return { coveragePercent, yearsRemaining: null };
      const targetPanels = allocated + TOTAL_PANELS_FOR_FULL_COVERAGE * coveragePercent / 100;
      return { coveragePercent, yearsRemaining: Math.ceil(Math.max(0, targetPanels - total) / rate) };
    });
  });
  readonly composition = computed<DysonComposition>(() => {
    const tier = this.gameState.dysonPanelTier();
    return {
      basic: tier === 'basic' ? 100 : 0,
      mid: tier === 'mid' ? 100 : 0,
      hardened: tier === 'hardened' ? 100 : 0,
    };
  });
  readonly powerUsageRows = computed<DysonPowerUsageRow[]>(() => {
    const usage = this.cloudSettlements.powerUsage();
    return [
      ...(usage.lifeSupportGw > 0 ? [{ id: 'venus_cloud_settlement_life_support',
        label: `Cloud-settlement life support (${usage.settlementCount})`, location: 'Venus',
        demandGw: usage.lifeSupportGw, priority: 'critical' as const }] : []),
      ...(usage.activeLiftGw > 0 ? [{ id: 'venus_cloud_settlement_active_lift',
        label: 'Cloud-settlement active lift', location: 'Venus', demandGw: usage.activeLiftGw,
        priority: 'critical' as const }] : []),
    ];
  });
  readonly committedPowerGw = computed(() => this.powerUsageRows()
    .reduce((total, row) => total + row.demandGw, 0));

  private row(
    id: DysonAllocationRow['id'], label: string, detail: string, panelCount: number,
    total: number, status: DysonAllocationRow['status'],
  ): DysonAllocationRow {
    return {
      id, label, detail, panelCount, status,
      percentOfCurrentSwarm: reallocationPctOfCurrentSwarm(panelCount, total),
    };
  }
}
