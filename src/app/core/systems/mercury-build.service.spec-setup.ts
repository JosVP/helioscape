import { TestBed } from '@angular/core/testing';
import type { MercuryComponent } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import { makeDataFake, makeEventBusFake, makeGameStateFake } from './mercury-build.service.spec-helpers';

export function setup(components: MercuryComponent[] = [], opts: Parameters<typeof makeGameStateFake>[0] = {}) {
  const gameState = makeGameStateFake(opts);
  const data = makeDataFake(components);
  const eventBus = makeEventBusFake();
  TestBed.configureTestingModule({ providers: [MercuryBuildService,
    { provide: GameStateService, useValue: gameState }, { provide: DataService, useValue: data },
    { provide: EventBusService, useValue: eventBus },
  ] });
  return { service: TestBed.inject(MercuryBuildService), gameState, data, eventBus };
}