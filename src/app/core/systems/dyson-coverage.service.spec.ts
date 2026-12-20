import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { PlanetTerraformingState } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { DysonCoverageService, reallocationPctOfCurrentSwarm } from './dyson-coverage.service';
import {
  DYSON_ENERGY_PER_PANEL,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
  VENUS_SHADE_PANELS_REQUIRED,
  VENUS_TERMINATOR_MIRROR_PANELS,
} from './dyson.config';
import { DysonService } from './dyson.service';
import { VenusCloudSettlementService } from './colonization/venus-cloud-settlement.service';

function venusState(
  activeChoiceIds: string[] = [],
  stateFlags: Record<string, unknown> = {},
): PlanetTerraformingState {
  return {
    planetId: 'venus', currentPhaseId: 'venus_phase_1_cooling', phaseStartYear: 2030,
    effectivePhaseDuration: 100,
    activeChoiceIds, activeBoostIds: [], activeAlwaysAvailableIds: [], completedPhaseIds: [],
    completedPhaseYears: {},
    sliderValues: {}, pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
    stateFlags, waterLevelKm3: 0, controlledWater: null, asteroidDeliveries: [], dysonShadeInTransit: [],
    actionDeliveries: [],
    venusOpeningDecision: 'wild',
  };
}

describe('DysonCoverageService', () => {
  const panels = signal(VENUS_SHADE_PANELS_REQUIRED * 2);
  const terraform = signal<Record<string, PlanetTerraformingState>>({ venus: venusState() });
  const tier = signal<'basic' | 'mid' | 'hardened'>('basic');
  const launchedPanelsPerYear = signal(0);
  const powerUsage = signal({ settlementCount: 0, lifeSupportGw: 0, activeLiftGw: 0, totalGw: 0 });

  beforeEach(() => {
    panels.set(VENUS_SHADE_PANELS_REQUIRED * 2);
    terraform.set({ venus: venusState() });
    tier.set('basic');
    launchedPanelsPerYear.set(0);
    powerUsage.set({ settlementCount: 0, lifeSupportGw: 0, activeLiftGw: 0, totalGw: 0 });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      DysonCoverageService,
      { provide: GameStateService, useValue: {
        dysonPanelCount: panels.asReadonly(), terraforming: terraform.asReadonly(),
        dysonPanelTier: tier.asReadonly(),
      } },
      { provide: DysonService, useValue: {
        dysonPanelsLaunchedPerYear: launchedPanelsPerYear.asReadonly(),
      } },
      { provide: VenusCloudSettlementService, useValue: {
        powerUsage: powerUsage.asReadonly(),
      } },
    ] });
  });

  it('uses current swarm count as reallocation denominator', () => {
    expect(reallocationPctOfCurrentSwarm(25, 100)).toBe(25);
    expect(reallocationPctOfCurrentSwarm(25, 0)).toBe(0);
  });

  it('borrows shade panels and returns them after dedicated infrastructure replaces them', () => {
    const service = TestBed.inject(DysonCoverageService);
    terraform.set({ venus: venusState(['venus_p1_dyson_redeploy']) });
    expect(service.allocatedPanelCount()).toBe(VENUS_SHADE_PANELS_REQUIRED);
    expect(service.coverageContributingPanelCount()).toBe(VENUS_SHADE_PANELS_REQUIRED);

    terraform.set({ venus: venusState(['venus_p1_dyson_redeploy', 'venus_p1_dedicated_mirror']) });
    expect(service.allocatedPanelCount()).toBe(0);
    expect(service.coverageContributingPanelCount()).toBe(VENUS_SHADE_PANELS_REQUIRED * 2);
  });

  it.each([
    ['shade', venusState(['venus_p1_dyson_redeploy']), VENUS_SHADE_PANELS_REQUIRED],
    ['shade and day/night mirrors',
      venusState(['venus_p1_dyson_redeploy'], { venus_terminator_mirror_panels_borrowed: true }),
      VENUS_SHADE_PANELS_REQUIRED + VENUS_TERMINATOR_MIRROR_PANELS],
  ])('reaches 100% net coverage with %s borrowed', (_label, state, allocated) => {
    const service = TestBed.inject(DysonCoverageService);
    terraform.set({ venus: state });
    panels.set(TOTAL_PANELS_FOR_FULL_COVERAGE + allocated);

    expect(service.coverageContributingPanelCount()).toBe(TOTAL_PANELS_FOR_FULL_COVERAGE);
    expect(service.coveragePercent()).toBe(100);
    expect(service.totalOutputWatts()).toBe(TOTAL_PANELS_FOR_FULL_COVERAGE * DYSON_ENERGY_PER_PANEL.basic);
    expect(service.milestoneProjections().at(-1)?.yearsRemaining).toBe(0);
  });

  it('reacts to throughput and allocation changes in milestone projections', () => {
    const service = TestBed.inject(DysonCoverageService);
    panels.set(TOTAL_PANELS_FOR_FULL_COVERAGE / 10);
    expect(service.panelGrowthPerYear()).toBe(0);
    expect(service.milestoneProjections()[0].yearsRemaining).toBeNull();

    launchedPanelsPerYear.set(TOTAL_PANELS_FOR_FULL_COVERAGE / 100);
    const initial = service.milestoneProjections()[0].yearsRemaining;
    launchedPanelsPerYear.set(TOTAL_PANELS_FOR_FULL_COVERAGE / 20);
    expect(service.milestoneProjections()[0].yearsRemaining).toBeLessThan(initial ?? Infinity);

    terraform.set({ venus: venusState(['venus_p1_dyson_redeploy']) });
    expect(service.milestoneProjections()[0].yearsRemaining).toBeGreaterThan(3);
  });

  it('reports active lift as power use without allocating panels', () => {
    const service = TestBed.inject(DysonCoverageService);
    powerUsage.set({ settlementCount: 2, lifeSupportGw: 30, activeLiftGw: 60, totalGw: 90 });

    expect(service.powerUsageRows()).toEqual([
      expect.objectContaining({ id: 'venus_cloud_settlement_life_support', demandGw: 30 }),
      expect.objectContaining({ id: 'venus_cloud_settlement_active_lift', demandGw: 60 }),
    ]);
    expect(service.allocationRows().map((row) => row.id)).not.toContain('cloud_settlement_active_lift');
    expect(service.allocatedPanelCount()).toBe(0);
  });
});
