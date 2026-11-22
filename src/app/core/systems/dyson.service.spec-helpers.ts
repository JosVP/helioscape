import { signal } from '@angular/core';
import type { PlacedBuilding, ResourceStore } from '@app/core/models';
import { Subject } from 'rxjs';
import { vi } from 'vitest';

export interface DysonFakeOptions {
  readonly panelCount?: number;
  readonly panelsAwaitingLaunch?: number;
  readonly tier?: 'basic' | 'mid' | 'hardened';
  readonly coveragePercent?: number;
  readonly resources?: ResourceStore;
  readonly buildings?: PlacedBuilding[];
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
    status: 'operational',
    buildProgressYears: 10,
    totalBuildYears: 10,
    ...overrides,
  };
}

function createGameStateFake(options: DysonFakeOptions) {
  const panelCount = signal(options.panelCount ?? 0);
  const panelsAwaitingLaunch = signal(options.panelsAwaitingLaunch ?? 0);
  const tier = signal(options.tier ?? 'basic');
  const coverage = signal(options.coveragePercent ?? 0);
  const resources = signal(options.resources ?? makeResources());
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
  return {
    dysonPanelCount: panelCount.asReadonly(),
    dysonPanelsAwaitingLaunch: panelsAwaitingLaunch.asReadonly(),
    dysonPanelTier: tier.asReadonly(),
    dysonCoveragePercent: coverage.asReadonly(),
    mercuryResources: resources.asReadonly(),
    mercuryBuildings: buildings.asReadonly(),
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
    getMercuryBuilding: vi.fn((id: string) => ({
      id,
      effects: id === 'factory'
        ? [{ type: 'dyson_panels_per_year', amount: factoryPanelRate }]
        : id === 'mass_driver'
          ? [{ type: 'dyson_launch_capacity_per_year', amount: massDriverCapacity }]
          : [],
    })),
  };
}

export function makeEventBusFake() {
  return {
    dysonEnergyUpdated$: new Subject<number>(),
    milestoneReached$: new Subject<string>(),
  };
}
