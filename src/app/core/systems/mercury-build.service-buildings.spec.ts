import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER, NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER }
  from './simulation-test-providers';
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
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        status: 'building',
        buildProgressYears,
        totalBuildYears,
      }],
    });
    TestBed.configureTestingModule({
      providers: [
        MercuryBuildService,
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
        NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER,
        { provide: DataService, useValue: makeDataFake() },
        { provide: EventBusService, useValue: makeEventBusFake() },
        { provide: GameStateService, useValue: gameState },
      ],
    });
    return { service: TestBed.inject(MercuryBuildService), gameState };
  }

  it('advances a placed building even when the orbital queue is empty', () => {
    const { service, gameState } = setup(0, 3);

    service.processMonth(2033, 1);

    expect(gameState.updateBuildingProgress).toHaveBeenCalledWith('placed-1', 1 / 12);
    expect(gameState.advanceMercuryBuildProgress).not.toHaveBeenCalled();
  });

  it('marks a placed building operational on its final build year', () => {
    const { service, gameState } = setup(2, 3);

    for (let month = 1; month <= 12; month += 1) service.processMonth(2035, month);

    expect(gameState.updateBuildingStatus).toHaveBeenCalledWith('placed-1', 'operational', 2036);
    expect(gameState.updateBuildingProgress).toHaveBeenCalledTimes(11);
  });

  it('commissions a refinery with one miner assigned to its slot', () => {
    const { service, gameState } = setup(4, 5, 'refinery');

    for (let month = 1; month <= 12; month += 1) service.processMonth(2037, month);

    expect(gameState.addMinerToPool).toHaveBeenCalledWith(1);
    expect(gameState.assignMiner).toHaveBeenCalledWith('r_10_10');
    expect(gameState.mercuryMiners()).toEqual({
      poolCount: 0,
      assignments: { r_10_10: 1 },
    });
  });
});
