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
import { makeGameStateMock } from './terraforming.service.spec-state-mock';
import { makeDataMock, makeEventBusMock } from './terraforming.service.spec-data-mocks';

export { makeVisualParams, makePlanetState, makeTerraformingState, makePhase } from './terraforming.service.spec-fixtures';
export { makeGameStateMock } from './terraforming.service.spec-state-mock';
export { makeDataMock, makeEventBusMock } from './terraforming.service.spec-data-mocks';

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
      { provide: GameLoopService, useValue: { runId: signal<number | null>(null) } },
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
          disableTerraformingStartingGate: signal(false).asReadonly(),
          oneSecondTerraforming: signal(false).asReadonly(),
          bypassTerraformingRequirements: signal(false),
        },
      },
    ],
  });
  return TestBed.inject(TerraformingService);
}


