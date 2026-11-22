// @vitest-environment jsdom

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
    const gameState = makeGameStateFake({
      deliveries: [
        {
          id: 'skyhook:mars:2032',
          componentId: 'skyhook',
          targetPlanet: 'mars',
          launchedYear: 2032,
          arrivalYear: 2034,
        },
      ],
    });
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

  it('marks both delivered Earth laser-power components independently', () => {
    const gameState = makeGameStateFake({
      deliveries: [
        {
          id: 'dyson_energy_relay:earth:2032',
          componentId: 'dyson_energy_relay',
          targetPlanet: 'earth',
          launchedYear: 2032,
          arrivalYear: 2033,
        },
        {
          id: 'laser_power_receiver:earth:2032',
          componentId: 'laser_power_receiver',
          targetPlanet: 'earth',
          launchedYear: 2032,
          arrivalYear: 2033,
        },
      ],
    });
    TestBed.configureTestingModule({
      providers: [
        MercuryBuildService,
        { provide: GameStateService, useValue: gameState },
        { provide: DataService, useValue: makeDataFake() },
        { provide: EventBusService, useValue: makeEventBusFake() },
      ],
    });

    TestBed.inject(MercuryBuildService).processYear(2033);

    expect(gameState.earthFlags()['terraforming_infrastructure:earth:dyson_energy_relay']).toBe(
      true
    );
    expect(gameState.earthFlags()['terraforming_infrastructure:earth:laser_power_receiver']).toBe(
      true
    );
  });
});
