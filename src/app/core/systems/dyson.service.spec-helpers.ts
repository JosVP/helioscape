import { computed, signal } from '@angular/core';
import type {
  DysonAnnualFundingRequest, PlanetTerraformingState, PlacedBuilding, ResourceStore,
} from '@app/core/models';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { DYSON_ENERGY_PER_PANEL } from './dyson.config';
import { buildDysonAllocationSnapshot } from '../services/game-state/dyson-state.selectors';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { settleDysonAnnualFunding } from '../services/game-state/dyson-annual-funding.reducer';
import { quoteMercuryPayment } from '../models/mercury-payment';

export interface DysonFakeOptions {
  readonly panelCount?: number;
  readonly panelsAwaitingLaunch?: number;
  readonly tier?: 'basic' | 'mid' | 'hardened';
  readonly coveragePercent?: number;
  readonly resources?: ResourceStore;
  readonly replenishmentTargets?: ResourceStore;
  readonly buildings?: PlacedBuilding[];
  readonly buildingOverdriveTiers?: Record<string, 1 | 2>;
  readonly terraforming?: Record<string, PlanetTerraformingState>;
  readonly completedMilestones?: string[];
  readonly hasMassDriver?: boolean;
  readonly hasFactory?: boolean;
  readonly queueBusy?: boolean;
  readonly multiplier?: number;
}

export function makeResources(overrides: Partial<ResourceStore> = {}): ResourceStore {
  return { commonOre: 100, rareMetals: 0, polarVolatiles: 0, ...overrides };
}

export function makeBuilding(overrides: Partial<PlacedBuilding> = {}): PlacedBuilding {
  return {
    id: 'building-1',
    buildingId: 'factory',
    col: 0,
    row: 0,
    paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    status: 'operational',
    buildProgressYears: 10,
    totalBuildYears: 10,
    ...overrides,
  };
}

export function createVenusTerraformingTestState(
  activeChoiceIds: string[] = [],
  stateFlags: Record<string, unknown> = {},
): PlanetTerraformingState {
  return {
    planetId: 'venus',
    currentPhaseId: 'venus_phase_1_cooling',
    phaseStartYear: 2033,
    effectivePhaseDuration: 100,
    activeChoiceIds,
    activeBoostIds: [],
    activeAlwaysAvailableIds: [],
    venusOpeningDecision: 'wild',
    sliderValues: {},
    pendingPhaseEvent: null,
    firedPhaseEventIds: [],
    crossPlanetFlagsSet: [],
    completedPhaseIds: [],
    completedPhaseYears: {},
    stateFlags,
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null,
  };
}

function createGameStateFake(options: DysonFakeOptions) {
  const panelCount = signal(options.panelCount ?? 0);
  const panelsAwaitingLaunch = signal(options.panelsAwaitingLaunch ?? 0);
  const tier = signal(options.tier ?? 'basic');
  const terraforming = signal(options.terraforming ?? {});
  const coverage = signal(options.coveragePercent ?? 0);
  const resources = signal(options.resources
    ?? { commonOre: 10_000, rareMetals: 10_000, polarVolatiles: 1_000 });
  const replenishmentTargets = signal(options.replenishmentTargets
    ?? preparedColonizationContracts.dysonFunding.replenishmentTargets);
  const buildings = signal<PlacedBuilding[]>([
    ...(options.hasMassDriver === false
      ? []
      : [makeBuilding({ id: 'mass-driver', buildingId: 'mass_driver' })]),
    ...(options.hasFactory === false
      ? []
      : [makeBuilding({ id: 'factory' })]),
    ...(options.buildings ?? []),
  ]);
  const milestones = signal(options.completedMilestones ?? []);
  const buildingOverdriveTiers = signal(options.buildingOverdriveTiers ?? {});
  const energyWatts = computed(() => buildDysonAllocationSnapshot(
    panelCount(), terraforming(),
  ).growthPanels * DYSON_ENERGY_PER_PANEL[tier()]);
  return {
    quoteMercuryPayment,
    getMercuryPaymentMultiplier: () => 1,
    payMercuryPayment: vi.fn((cost: Readonly<Partial<ResourceStore>>) => {
      const payment = quoteMercuryPayment(cost);
      const current = resources();
      if (current.commonOre < payment.commonOre || current.rareMetals < payment.rareMetals
        || current.polarVolatiles < payment.polarVolatiles) return false;
      resources.set({ commonOre: current.commonOre - payment.commonOre,
        rareMetals: current.rareMetals - payment.rareMetals,
        polarVolatiles: current.polarVolatiles - payment.polarVolatiles });
      return true;
    }),
    dysonPanelCount: panelCount.asReadonly(),
    dysonPanelsAwaitingLaunch: panelsAwaitingLaunch.asReadonly(),
    dysonPanelTier: tier.asReadonly(),
    dysonEnergyWatts: energyWatts,
    dysonCoveragePercent: coverage.asReadonly(),
    terraforming: terraforming.asReadonly(),
    mercuryReplenishmentTargets: replenishmentTargets.asReadonly(),
    mercuryResources: resources.asReadonly(),
    mercuryAvailableResources: resources.asReadonly(),
    mercuryBuildings: buildings.asReadonly(),
    mercuryBuildingOverdriveTiers: buildingOverdriveTiers.asReadonly(),
    completedMilestones: milestones.asReadonly(),
    gameYear: signal(2033).asReadonly(),
    timelineRevision: signal(0).asReadonly(),
    timelineOriginYear: signal(2033).asReadonly(),
    effectiveDysonMultiplier: signal(options.multiplier ?? 1).asReadonly(),
    mercuryBuildQueue: signal(options.queueBusy ? [{}] : []).asReadonly(),
    setDysonState: vi.fn((count: number, percent: number, _watts: number, backlog: number) => {
      panelCount.set(count);
      coverage.set(percent);
      panelsAwaitingLaunch.set(backlog);
    }),
    setDysonPanelTier: vi.fn((value: 'basic' | 'mid' | 'hardened') => tier.set(value)),
    commitDysonAnnualFunding: vi.fn((request: DysonAnnualFundingRequest) => {
      const reduction = settleDysonAnnualFunding({
        ...request, currentPanelCount: panelCount(), currentBacklog: panelsAwaitingLaunch(),
        requiredAllocatedPanels: buildDysonAllocationSnapshot(panelCount(), terraforming())
          .requiredAllocatedPanels,
        tier: tier(), resources: resources(), availableResources: resources(),
        replenishmentTargets: replenishmentTargets(),
        tuning: preparedColonizationContracts.dysonFunding,
      });
      if (reduction.status !== 'ready') throw new Error('Invalid Dyson test funding request');
      resources.set(reduction.resources);
      panelCount.set(reduction.result.panelCount);
      coverage.set(reduction.result.coveragePercent);
      panelsAwaitingLaunch.set(reduction.result.panelsAwaitingLaunch);
      return reduction.result;
    }),
    updateMercuryResources: vi.fn((delta: Partial<ResourceStore>) => resources.update((current) => ({
      commonOre: current.commonOre + (delta.commonOre ?? 0),
      rareMetals: current.rareMetals + (delta.rareMetals ?? 0),
      polarVolatiles: current.polarVolatiles + (delta.polarVolatiles ?? 0),
    }))),
    completeMilestone: vi.fn((id: string) => milestones.update((current) => [...current, id])),
  };
}

export type DysonGameStateFake = ReturnType<typeof createGameStateFake>;

export function makeGameStateFake(options: DysonFakeOptions = {}): DysonGameStateFake {
  return createGameStateFake(options);
}

export function makeDataFake(factoryPanelRate = 4e12, massDriverCapacity = 32e12) {
  return {
    getColonizationContractDefinitions: vi.fn(() => preparedColonizationContracts),
    getMercuryBuilding: vi.fn((id: string) => ({
      id,
      effects: id === 'factory'
        ? [{ type: 'dyson_panels_per_year', amount: factoryPanelRate }]
        : id === 'mass_driver'
          ? [{ type: 'dyson_launch_capacity_per_year', amount: massDriverCapacity }]
          : [],
    })),
    getMercuryOverdriveTier: vi.fn((tier: 1 | 2) => ({
      tier, label: '', cost: { commonOre: 1, rareMetals: 1, polarVolatiles: 0 },
      outputMultiplier: tier === 1 ? 1.25 : 1.5,
    })),
  };
}

export function makeEventBusFake() {
  return {
    dysonEnergyUpdated$: new Subject<number>(),
    milestoneReached$: new Subject<string>(),
  };
}
