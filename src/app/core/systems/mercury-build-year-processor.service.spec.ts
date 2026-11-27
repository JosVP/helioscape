import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildYearProcessorService } from './mercury-build-year-processor.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { makeGameStateFake, makeQueueEntry, makeResourceStore } from './mercury-build.service.spec-helpers';

afterEach(() => TestBed.resetTestingModule());

function setup(transitYears = 2) {
  const state = makeGameStateFake({ gameYear: 2100,
    resourceRates: makeResourceStore({ commonOre: 5 }),
    queue: [makeQueueEntry({ progressYears: 1, totalYears: 2 }),
      makeQueueEntry({ componentId: 'bioreactor', totalYears: 1 })],
    buildings: [{ id: 'rig', buildingId: 'mining_outpost', col: 49, row: 47,
      status: 'building', buildProgressYears: 2, totalBuildYears: 3 }],
    deliveries: [{ id: 'incoming', componentId: 'bioreactor', targetPlanet: 'mars',
      launchedYear: 2030, arrivalYear: 2034 }],
  });
  const refinery = { commissionIncludedMiners: vi.fn() };
  const audio = { isInitialised: () => true, playSfx: vi.fn() };
  const event = { mercuryBuildCompleted$: { next: vi.fn() } };
  const completeCloud = vi.fn(() => true);
  const crossFlag = vi.fn();
  TestBed.configureTestingModule({ providers: [
    { provide: GameStateService, useValue: { ...state,
      completeVenusCloudSettlementComponent: completeCloud, setCrossPlanetFlag: crossFlag } },
    { provide: DataService, useValue: { getMercuryDestination: () => ({ transitYears }) } },
    { provide: MercuryRefineryService, useValue: refinery },
    { provide: AudioService, useValue: audio }, { provide: EventBusService, useValue: event },
  ] });
  return { processor: TestBed.inject(MercuryBuildYearProcessorService), state,
    refinery, audio, event, completeCloud, crossFlag };
}

describe('Explicit-year Mercury processor', () => {
  it('preserves arrivals, surface/miners, credit, one prepaid advance/launch/shift order', () => {
    const test = setup();
    const { state } = test;
    test.processor.processYear(2034);
    const order = [state.applyComponentArrival, state.updateBuildingStatus,
      test.refinery.commissionIncludedMiners, state.updateMercuryResources,
      state.advanceMercuryBuildProgress, state.addMercuryComponentDelivery,
      state.shiftMercuryBuildQueue].map(spy => spy.mock.invocationCallOrder[0]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(state.updateBuildingStatus).toHaveBeenCalledExactlyOnceWith('rig', 'operational', 2034);
    expect(state.updateMercuryResources).toHaveBeenCalledExactlyOnceWith(makeResourceStore({ commonOre: 5 }));
    expect(state.mercuryComponentDeliveries()).toEqual([{
      id: 'odn:mars:2034:2', componentId: 'odn', targetPlanet: 'mars',
      launchedYear: 2034, arrivalYear: 2036, projectId: undefined,
    }]);
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(0);
    expect(state.gameYear()).toBe(2100);
  });

  it('arrival-only processing performs no resource, surface, miner or fabrication work', () => {
    const { processor, state, refinery, audio, event } = setup();
    processor.reconcileArrivals(2034);
    processor.reconcileArrivals(2034);
    expect(state.updateMercuryResources).not.toHaveBeenCalled();
    expect(state.updateBuildingStatus).not.toHaveBeenCalled();
    expect(refinery.commissionIncludedMiners).not.toHaveBeenCalled();
    expect(state.advanceMercuryBuildProgress).not.toHaveBeenCalled();
    expect(event.mercuryBuildCompleted$.next).toHaveBeenCalledExactlyOnceWith('bioreactor');
    expect(audio.playSfx).toHaveBeenCalledExactlyOnceWith('mercury_build_complete');
  });

  it('stamps cloud completion with the supplied observation year, not final clock or due year', () => {
    const test = setup();
    test.state.addMercuryComponentDelivery({ id: 'cloud', componentId: 'cloud_settlement_frame',
      targetPlanet: 'venus', projectId: 'city', launchedYear: 2020, arrivalYear: 2021 });
    test.processor.reconcileArrivals(2033);
    expect(test.completeCloud).toHaveBeenCalledExactlyOnceWith('city', 'cloud_settlement_frame', 2033);
    expect(test.crossFlag).toHaveBeenCalledExactlyOnceWith('venus', 'venus_first_cloud_settlement');
    expect(test.state.gameYear()).toBe(2100);
  });

  it('keeps zero-transit launch pending until the next invocation arrival pass', () => {
    const { processor, state } = setup(0);
    processor.processYear(2034);
    expect(state.mercuryComponentDeliveries()[0]?.arrivalYear).toBe(2034);
    expect(state.applyComponentArrival).toHaveBeenCalledTimes(1);
    processor.processYear(2035);
    expect(state.applyComponentArrival).toHaveBeenCalledWith('mars', 'odn');
  });

  it('trains one miner on invocation and leaves the successor untouched', () => {
    const { processor, state } = setup();
    state._setQueue([makeQueueEntry({ componentId: 'miner', targetPlanet: 'mercury', totalYears: 1 }),
      makeQueueEntry({ totalYears: 1 })]);
    processor.processYear(2034);
    expect(state.addMinerToPool).toHaveBeenCalledExactlyOnceWith(1);
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(0);
    expect(state.gameYear()).toBe(2100);
  });
});