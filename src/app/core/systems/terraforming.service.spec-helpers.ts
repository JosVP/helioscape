import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { TerraformingService } from './terraforming.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { MercuryBuildService } from './mercury-build.service';
import { LogisticsService } from './logistics.service';
import { makeGameStateMock as makeBaseGameStateMock } from './terraforming.service.spec-state-mock';
import { makeDataMock as makeBaseDataMock, makeEventBusMock } from './terraforming.service.spec-data-mocks';
import { createInitialEuropaImpactMission, createInitialJovianExportNetworks } from '@app/core/models';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';

export { makeVisualParams, makePlanetState, makeTerraformingState, makePhase } from './terraforming.service.spec-fixtures';
export { makeEventBusMock } from './terraforming.service.spec-data-mocks';

// Preserve the split factories; adapt only the incoming state/catalog contract here.
export function makeGameStateMock(opts: Parameters<typeof makeBaseGameStateMock>[0]) {
  const state = makeBaseGameStateMock(opts);
  return {
    ...state,
    commitMoonImpactOrder: vi.fn((_source: string, solarDay: number, ocean: number) => {
      state.setEuropaSolarDayResult(solarDay, ocean);
      state.setVenusOpeningDecision('europa_impact');
      return true;
    }),
    europaImpactMission: signal(createInitialEuropaImpactMission()).asReadonly(),
    jovianExportNetworks: signal(createInitialJovianExportNetworks()).asReadonly(),
    mercuryBuildQueue: signal([]).asReadonly(),
    mercuryComponentDeliveries: signal([]).asReadonly(),
    completeDueEuropaImpactMission: vi.fn(),
    startEuropaImpactMission: vi.fn(),
    activateJovianExportNetwork: vi.fn(),
    progressJovianExportNetwork: vi.fn(),
    applyJovianExportDelivery: vi.fn(),
  };
}

export function makeDataMock() {
  const base = makeBaseDataMock();
  return {
    ...base,
    getMercuryComponent: vi.fn((id: string) => id.startsWith('europa_') ? {
      id, unlockCondition: null, cost: { commonOre: 20, rareMetals: 30, polarVolatiles: 3 },
    } : undefined),
    getTerraformingPlanet: vi.fn((id: string) => {
      const planet = base.getTerraformingPlanet(id);
      if (!planet.openingDecision) return planet;
      return { ...planet, openingDecision: { ...planet.openingDecision,
        choices: planet.openingDecision.choices.map((choice) => ({ ...choice,
          europaImpactConfig: { ...choice.europaImpactConfig, redirectionYears: 60 },
        })),
      } };
    }),
  };
}

// ---------------------------------------------------------------------------
// Test setup helper
// ---------------------------------------------------------------------------

export function setup(
  gameState: ReturnType<typeof makeGameStateMock>,
  data: Partial<ReturnType<typeof makeDataMock>> = makeDataMock(),
  eventBus: ReturnType<typeof makeEventBusMock> = makeEventBusMock(),
): TerraformingService {
  const dataMock = { ...makeDataMock(), ...data };
  TestBed.configureTestingModule({
    providers: [
      TerraformingService,
      { provide: DataService, useValue: dataMock },
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: eventBus },
      { provide: GameLoopService, useValue: {
        runId: signal<number | null>(null), pauseFor: vi.fn(),
      } },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      {
        provide: MercuryBuildService,
        useValue: { queueComponent: vi.fn(() => true), countQueuedAndBuilt: vi.fn(() => 0) },
      },
      { provide: LogisticsService, useValue: { isOperational: vi.fn(() => false) } },
      {
        provide: DebugService,
        useValue: {
          mercuryBaseAvailable: signal(false).asReadonly(),
          crashEuropa: signal(false).asReadonly(),
          enableTerraforming: signal(false).asReadonly(),
          oneSecondTerraforming: signal(false).asReadonly(),
          bypassTerraformingRequirements: signal(false),
        },
      },
    ],
  });
  return TestBed.inject(TerraformingService);
}


