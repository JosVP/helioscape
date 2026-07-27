import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import {
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
} from './mercury-build.service.spec-helpers';

describe('MercuryBuildService placed-building progress', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup(buildProgressYears: number, totalBuildYears: number): {
    service: MercuryBuildService;
    gameState: ReturnType<typeof makeGameStateFake>;
  } {
    const gameState = makeGameStateFake({
      queue: [],
      buildings: [{
        id: 'placed-1',
        buildingId: 'solar_array',
        col: 10,
        row: 10,
        status: 'building',
        buildProgressYears,
        totalBuildYears,
      }],
    });
    TestBed.configureTestingModule({
      providers: [
        MercuryBuildService,
        { provide: DataService, useValue: makeDataFake() },
        { provide: EventBusService, useValue: makeEventBusFake() },
        { provide: GameStateService, useValue: gameState },
      ],
    });
    return { service: TestBed.inject(MercuryBuildService), gameState };
  }

  it('advances a placed building even when the orbital queue is empty', () => {
    const { service, gameState } = setup(0, 3);

    service.processYear(2033);

    expect(gameState.updateBuildingProgress).toHaveBeenCalledWith('placed-1', 1);
    expect(gameState.advanceMercuryBuildProgress).not.toHaveBeenCalled();
  });

  it('marks a placed building operational on its final build year', () => {
    const { service, gameState } = setup(2, 3);

    service.processYear(2035);

    expect(gameState.updateBuildingStatus).toHaveBeenCalledWith('placed-1', 'operational');
    expect(gameState.updateBuildingProgress).not.toHaveBeenCalled();
  });
});
