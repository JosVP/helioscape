import { TestBed } from '@angular/core/testing';
import { BioPhaseService } from './bio-phase.service';
import type { BioPhaseDef } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';
import {
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
} from './bio-phase.service.spec-helpers';

export interface BioPhaseTestContext {
  service: BioPhaseService;
  gameState: ReturnType<typeof makeGameStateFake>;
  eventBus: ReturnType<typeof makeEventBusFake>;
}

export function setupBioPhaseTest(
  defs: Record<string, BioPhaseDef[]> = {},
  gameStateOpts: Parameters<typeof makeGameStateFake>[0] = {},
): BioPhaseTestContext {
  const gameState = makeGameStateFake(gameStateOpts);
  const data = makeDataFake(defs);
  const eventBus = makeEventBusFake();

  TestBed.configureTestingModule({
    providers: [
      BioPhaseService,
      { provide: DataService, useValue: data },
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: eventBus },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
    ],
  });

  return { service: TestBed.inject(BioPhaseService), gameState, eventBus };
}