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
} from './mercury-build.service.spec-helpers';

describe('MercuryBuildService logistics arrival', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('marks a delivered skyhook operational only for its target planet', () => {
    const gameState = makeGameStateFake({ deliveries: [{
      id: 'skyhook:mars:2032', componentId: 'skyhook', targetPlanet: 'mars',
      launchedYear: 2032, arrivalYear: 2033,
    }] });
    TestBed.configureTestingModule({
      providers: [
        MercuryBuildService,
        { provide: GameStateService, useValue: gameState },
        { provide: DataService, useValue: makeDataFake() },
        { provide: EventBusService, useValue: makeEventBusFake() },
      ],
    });

    TestBed.inject(MercuryBuildService).processYear(2033);

    expect(gameState.earthFlags()['terraforming_infrastructure:mars:skyhook']).toBe(true);
    expect(gameState.earthFlags()['terraforming_infrastructure:venus:skyhook']).toBeUndefined();
  });
});
