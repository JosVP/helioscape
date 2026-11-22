import { TestBed } from '@angular/core/testing';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { MercuryBuildService } from './mercury-build.service';
import {
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makeQueueEntry,
} from './mercury-build.service.spec-helpers';

describe('MercuryBuildService logistics arrival', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('marks a delivered skyhook operational only for its target planet', () => {
    const gameState = makeGameStateFake({ queue: [makeQueueEntry({
      componentId: 'skyhook', targetPlanet: 'mars', progressYears: 4, totalYears: 5,
    })] });
    TestBed.configureTestingModule({
      providers: [
        MercuryBuildService,
        { provide: GameStateService, useValue: gameState },
        { provide: DataService, useValue: makeDataFake() },
        { provide: EventBusService, useValue: makeEventBusFake() },
      ],
    });

    const service = TestBed.inject(MercuryBuildService);
    service.processYear(2033);
    expect(gameState.earthFlags()['terraforming_infrastructure:mars:skyhook']).toBeUndefined();
    expect(gameState.mercuryComponentDeliveries()).toHaveLength(1);
    gameState._advanceYear();
    service.processYear(2034);

    expect(gameState.earthFlags()['terraforming_infrastructure:mars:skyhook']).toBe(true);
    expect(gameState.earthFlags()['terraforming_infrastructure:venus:skyhook']).toBeUndefined();
  });
});
