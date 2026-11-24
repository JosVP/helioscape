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

  function setup(buildProgressYears: number, totalBuildYears: number, buildingId = 'solar_array'): {
    service: MercuryBuildService;
    gameState: ReturnType<typeof makeGameStateFake>;
  } {
    const gameState = makeGameStateFake({
      queue: [],
      buildings: [{
        id: 'placed-1',
        buildingId,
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

    expect(gameState.updateBuildingStatus).toHaveBeenCalledWith('placed-1', 'operational', 2035);
    expect(gameState.updateBuildingProgress).not.toHaveBeenCalled();
  });

  it('commissions a refinery with one miner assigned to its slot', () => {
    const { service, gameState } = setup(4, 5, 'refinery');

    service.processYear(2037);

    expect(gameState.addMinerToPool).toHaveBeenCalledWith(1);
    expect(gameState.assignMiner).toHaveBeenCalledWith('r_10_10');
    expect(gameState.mercuryMiners()).toEqual({
      poolCount: 0,
      assignments: { r_10_10: 1 },
    });
  });
});
