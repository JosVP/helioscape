import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceMercuryWorkMonth } from '@app/core/models/mercury-work-progress';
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
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'building', buildProgressYears: 2, totalBuildYears: 3 }],
    deliveries: [{ id: 'incoming', componentId: 'bioreactor', targetPlanet: 'mars',
      launchedYear: 2030, launchedMonth: 0, arrivalYear: 2034, arrivalMonth: 0 }],
  });
  const refinery = { commissionIncludedMiners: vi.fn() };
  const audio = { isInitialised: () => true, playSfx: vi.fn() };
  const event = { mercuryBuildCompleted$: { next: vi.fn() } };
  const completeCloud = vi.fn(() => ({ accepted: true, settlementCreated: true }));
  const completeTerminator = vi.fn(() => ({ accepted: true, cityCreated: true }));
  const completeOutpost = vi.fn(() => true);
  const crossFlag = vi.fn();
  TestBed.configureTestingModule({ providers: [
    { provide: GameStateService, useValue: { ...state,
      completeVenusCloudSettlementComponent: completeCloud,
      completeVenusTerminatorComponent: completeTerminator,
      completeResearchOutpostDelivery: completeOutpost, setCrossPlanetFlag: crossFlag } },
    { provide: DataService, useValue: { getMercuryDestination: () => ({ transitYears }) } },
    { provide: MercuryRefineryService, useValue: refinery },
    { provide: AudioService, useValue: audio }, { provide: EventBusService, useValue: event },
  ] });
  return { processor: TestBed.inject(MercuryBuildYearProcessorService), state,
    refinery, audio, event, completeCloud, completeTerminator, completeOutpost, crossFlag };
}

describe('Monthly Mercury processor', () => {
  it('resolves due arrivals before one month of construction and fabrication', () => {
    const test = setup();
    const { state } = test;
    test.processor.processMonth(2034, 1);
    const order = [state.applyComponentArrival, state.updateBuildingProgress,
      state.advanceMercuryBuildProgress].map(spy => spy.mock.invocationCallOrder[0]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(state.updateBuildingProgress).toHaveBeenCalledExactlyOnceWith('rig', 25 / 12);
    expect(state.advanceMercuryBuildProgress).toHaveBeenCalledOnce();
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(advanceMercuryWorkMonth(1, 2));
    expect(state.updateMercuryResources).not.toHaveBeenCalled();
    expect(state.gameYear()).toBe(2100);
  });

  it('credits output at the annual boundary separately from monthly work', () => {
    const { processor, state } = setup();
    processor.processYear(2034);
    expect(state.updateMercuryResources).toHaveBeenCalledExactlyOnceWith(makeResourceStore({ commonOre: 5 }));
    expect(state.beginAnnualMercuryAccounting).toHaveBeenCalledExactlyOnceWith(2034);
    expect(state.recordAnnualMercuryMining).toHaveBeenCalledExactlyOnceWith(
      2034, makeResourceStore({ commonOre: 5 }), makeResourceStore(),
    );
    expect(state.updateBuildingStatus).not.toHaveBeenCalled();
    expect(state.advanceMercuryBuildProgress).not.toHaveBeenCalled();
  });

  it('commissions and launches work on its twelfth-month boundary', () => {
    const test = setup(2);
    test.state._setBuildings([{ id: 'rig', buildingId: 'mining_outpost', col: 49, row: 47,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'building', buildProgressYears: 35 / 12, totalBuildYears: 3 }]);
    test.state._setQueue([makeQueueEntry({ progressYears: 23 / 12, totalYears: 2 })]);
    test.processor.processMonth(2034, 12);
    expect(test.state.updateBuildingStatus).toHaveBeenCalledExactlyOnceWith('rig', 'operational', 2035);
    expect(test.refinery.commissionIncludedMiners).toHaveBeenCalledOnce();
    expect(test.state.mercuryComponentDeliveries()).toEqual([{
      id: 'odn:mars:2035:0:2', componentId: 'odn', targetPlanet: 'mars',
      launchedYear: 2035, launchedMonth: 0, arrivalYear: 2037, arrivalMonth: 0, projectId: undefined,
    }]);
    expect(test.state.mercuryBuildQueue()).toEqual([]);
    expect(test.state.updateMercuryResources).not.toHaveBeenCalled();
  });

  it('keeps zero-transit launches pending until the next monthly arrival pass', () => {
    const { processor, state } = setup(0);
    state._setBuildings([]);
    state._setDeliveries([]);
    state._setQueue([makeQueueEntry({ progressYears: 11 / 12, totalYears: 1 })]);
    processor.processMonth(2033, 6);
    expect(state.mercuryComponentDeliveries()[0]).toMatchObject({
      launchedYear: 2033, launchedMonth: 6, arrivalYear: 2033, arrivalMonth: 7,
    });
    expect(state.applyComponentArrival).not.toHaveBeenCalled();
    processor.processMonth(2033, 7);
    expect(state.applyComponentArrival).toHaveBeenCalledWith('mars', 'odn');
  });

  it('reconciles an arrival at the loaded origin without replaying work', () => {
    const { processor, state, refinery, audio, event } = setup();
    processor.reconcileArrivals(2034, 0);
    processor.reconcileArrivals(2034, 0);
    expect(state.updateMercuryResources).not.toHaveBeenCalled();
    expect(state.updateBuildingStatus).not.toHaveBeenCalled();
    expect(refinery.commissionIncludedMiners).not.toHaveBeenCalled();
    expect(state.advanceMercuryBuildProgress).not.toHaveBeenCalled();
    expect(event.mercuryBuildCompleted$.next).toHaveBeenCalledExactlyOnceWith('bioreactor');
    expect(audio.playSfx).toHaveBeenCalledExactlyOnceWith('mercury_build_complete');
  });

  it('stamps cloud completion with the observed month boundary', () => {
    const test = setup();
    test.state.addMercuryComponentDelivery({ id: 'cloud', componentId: 'cloud_settlement_frame',
      targetPlanet: 'venus', projectId: 'city', projectKind: 'cloud_settlement',
      launchedYear: 2020, launchedMonth: 0,
      arrivalYear: 2021, arrivalMonth: 0 });
    test.processor.reconcileArrivals(2033, 0);
    expect(test.completeCloud).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      id: 'cloud', projectId: 'city', componentId: 'cloud_settlement_frame',
      arrivalYear: 2021, arrivalMonth: 0,
    }), { year: 2033, month: 0 });
    expect(test.crossFlag).toHaveBeenCalledExactlyOnceWith('venus', 'venus_first_cloud_settlement');
    expect(test.state.gameYear()).toBe(2100);
  });

  it('routes a Terminator delivery only to its own project completion owner', () => {
    const test = setup();
    test.state.addMercuryComponentDelivery({ id: 'terminator', componentId: 'venus_terminator_route_propulsion',
      targetPlanet: 'venus', projectId: 'city', projectKind: 'terminator', launchedYear: 2020, launchedMonth: 0,
      arrivalYear: 2021, arrivalMonth: 0 });
    test.processor.reconcileArrivals(2033, 0);
    expect(test.completeTerminator).toHaveBeenCalledOnce();
    expect(test.completeCloud).not.toHaveBeenCalled();
    expect(test.state.applyComponentArrival).not.toHaveBeenCalled();
    expect(test.state.mercuryComponentDeliveries()).toHaveLength(1);
    expect(test.crossFlag).not.toHaveBeenCalled();
  });

  it('routes an outpost delivery to its commissioning owner without applying a generic component', () => {
    const test = setup();
    test.state.addMercuryComponentDelivery({ id: 'outpost', componentId: 'research_outpost_supported_kit',
      targetPlanet: 'mars', projectId: 'outpost-project', projectKind: 'research_outpost',
      launchedYear: 2020, launchedMonth: 0, arrivalYear: 2021, arrivalMonth: 0 });
    test.processor.reconcileArrivals(2033, 0);
    expect(test.completeOutpost).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: 'outpost', projectId: 'outpost-project' }),
      { year: 2033, month: 0 },
    );
    expect(test.state.applyComponentArrival).not.toHaveBeenCalled();
    expect(test.state.mercuryComponentDeliveries().map(delivery => delivery.id)).toEqual(['incoming']);
  });

  it('trains one miner on completion and leaves the successor untouched', () => {
    const { processor, state } = setup();
    state._setBuildings([]);
    state._setQueue([makeQueueEntry({ componentId: 'miner', targetPlanet: 'mercury', totalYears: 1 }),
      makeQueueEntry({ totalYears: 1 })]);
    for (let month = 1; month <= 12; month += 1) processor.processMonth(2034, month);
    expect(state.addMinerToPool).toHaveBeenCalledExactlyOnceWith(1);
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(0);
    expect(state.gameYear()).toBe(2100);
  });
});
