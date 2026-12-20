import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventBusService } from '@app/core/services/event-bus.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
import { advanceMercuryMonths, drainMercuryMonths, queueMercuryMonths,
  mercurySnapshotAtYear, setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Mercury 05A prerequisite revision stress (local chronology only)', () => {
  for (const offset of [0, -4, 7]) {
    it(`discards two unflushed campaigns and retains latest ticks at origin offset ${offset}`, () => {
      const { state, saved, origin, processor } = setupMercuryYear();
      TestBed.tick();
      const work = vi.spyOn(processor, 'processYear');
      const events = vi.spyOn(TestBed.inject(EventBusService).mercuryBuildCompleted$, 'next');
      const credit = vi.spyOn(state, 'updateMercuryResources');
      queueMercuryMonths(state, 24);
      state.hydrate({ ...mercurySnapshotAtYear(saved, origin - 10),
        mercuryComponentDeliveries: [{ id: 'discarded', componentId: 'precipitationEngine',
         targetPlanet: 'mars', launchedYear: origin - 11, launchedMonth: 0,
         arrivalYear: origin - 10, arrivalMonth: 0 }] });
      queueMercuryMonths(state, 12);
      const latest = origin + offset;
      state.hydrate({ ...mercurySnapshotAtYear(saved, latest),
        mercuryBuildQueue: [{ id: `latest-miner-${offset}`, componentId: 'miner', targetPlanet: 'mercury',
          paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 1 }],
        mercuryComponentDeliveries: [{ id: 'latest', componentId: 'odn',
         targetPlanet: 'mars', launchedYear: latest - 1, launchedMonth: 0,
         arrivalYear: latest, arrivalMonth: 0 }] });
      queueMercuryMonths(state, 24);
      drainMercuryMonths();
      expect(work.mock.calls).toEqual([[latest + 1], [latest + 2]]);
      expect(events.mock.calls).toEqual([['odn'], ['miner']]);
      expect(state.earthFlags()[completedInfrastructureFlag('mars', 'precipitationEngine')])
        .not.toBe(true);
      expect(state.mercuryResources()).toEqual({ commonOre: 112, rareMetals: 100, polarVolatiles: 100 });
      expect(credit.mock.calls).toEqual([
        [{ commonOre: 5, rareMetals: 0, polarVolatiles: 0 }],
        [{ commonOre: 7, rareMetals: 0, polarVolatiles: 0 }],
      ]);
      expect(state.mercuryMiners()).toEqual({ poolCount: 1, assignments: { mine_z1_a: 1 } });
      expect(state.mercuryBuildings().map(row => row.commissionedYear)).toEqual([latest + 1, latest + 2]);
      expect(state.mercuryBuildQueue()).toEqual([]);
      expect(state.mercuryComponentDeliveries()).toEqual([]);
      expect(state.gameYear()).toBe(latest + 2);
      const result = state.serialise();
      TestBed.tick();
      expect(state.serialise()).toEqual(result);
      expect(events).toHaveBeenCalledTimes(2);
      expect(credit).toHaveBeenCalledTimes(2);
    });
  }

  it('observes a revision when replacement ticks return to the already processed root year', () => {
    const { state, saved, origin, processor } = setupMercuryYear();
    TestBed.tick();
    advanceMercuryMonths(state, 12);
    TestBed.tick();
    const work = vi.spyOn(processor, 'processYear');
    state.hydrate(mercurySnapshotAtYear(saved, origin - 1));
    advanceMercuryMonths(state, 24);
    expect(state.gameYear()).toBe(origin + 1);
    TestBed.tick();
    expect(work.mock.calls).toEqual([[origin], [origin + 1]]);
    expect(state.mercuryBuildings().map(row => row.commissionedYear)).toEqual([origin, origin + 1]);
    expect(state.mercuryResources().commonOre).toBe(112);
    expect(state.mercuryMiners()).toEqual({ poolCount: 1, assignments: { mine_z1_a: 1 } });
  });

  for (const loaded of [false, true]) {
    it(`due facts precede retained resource callbacks; future flags stay absent (loaded=${loaded})`, () => {
      const { state, saved, origin } = setupMercuryYear();
      const deliveries = [
        { id: 'due', componentId: 'odn', targetPlanet: 'mars' as const,
          launchedYear: origin - 2, launchedMonth: 0, arrivalYear: origin, arrivalMonth: 0 },
        { id: 'future', componentId: 'bioreactor', targetPlanet: 'mars' as const,
          launchedYear: origin - 1, launchedMonth: 0, arrivalYear: origin + 2, arrivalMonth: 0 },
      ];
      if (loaded) state.hydrate({ ...structuredClone(saved), mercuryBuildQueue: [],
        mercuryComponentDeliveries: deliveries });
      else {
        while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
        for (const delivery of deliveries) state.addMercuryComponentDelivery(delivery);
      }
      const observations: boolean[][] = [];
      const update = state.updateMercuryResources.bind(state);
      vi.spyOn(state, 'updateMercuryResources').mockImplementation(delta => {
        observations.push(['odn', 'bioreactor'].map(id =>
          state.earthFlags()[completedInfrastructureFlag('mars', id)] === true));
        update(delta);
      });
      const events = vi.spyOn(TestBed.inject(EventBusService).mercuryBuildCompleted$, 'next');
      advanceMercuryMonths(state, 36);
      expect(observations).toEqual([[true, false], [true, true], [true, true]]);
      expect(events.mock.calls).toEqual([['odn'], ['bioreactor']]);
      expect(state.mercuryResources().commonOre).toBe(119);
      expect(state.mercuryComponentDeliveries()).toEqual([]);
      expect(state.gameYear()).toBe(origin + 3);
    });
  }

  it('a zero-transit checkpoint reconciles at loaded origin before normal next-year work', () => {
    const { state, saved, origin, processor } = setupMercuryYear(0);
    state.hydrate({ ...structuredClone(saved), mercuryBuildQueue: [saved.mercuryBuildQueue[0]] });
    advanceMercuryMonths(state, 12);
    const checkpoint = structuredClone(state.serialise());
    expect(checkpoint.mercuryComponentDeliveries[0]?.arrivalYear).toBe(origin + 1);
    expect(checkpoint.mercuryComponentDeliveries[0]?.arrivalMonth).toBe(1);
    const events = vi.spyOn(TestBed.inject(EventBusService).mercuryBuildCompleted$, 'next');
    advanceMercuryMonths(state, 1);
    expect(events.mock.calls).toEqual([['odn']]);
    const normal = state.serialise();
    events.mockClear();
    const work = vi.spyOn(processor, 'processYear');
    state.hydrate(checkpoint);
    TestBed.tick();
    expect(work).not.toHaveBeenCalled();
    expect(events).not.toHaveBeenCalled();
    expect(state.mercuryComponentDeliveries()).toEqual(checkpoint.mercuryComponentDeliveries);
    advanceMercuryMonths(state, 1);
    expect(state.serialise()).toEqual(normal);
    expect(events).toHaveBeenCalledTimes(1);
    expect(work).not.toHaveBeenCalled();
  });

  it('destroy before first flush abandons both pending origin arrivals and retained annual work', () => {
    const { state, origin, processor } = setupMercuryYear();
    state.addMercuryComponentDelivery({ id: 'pending', componentId: 'odn', targetPlanet: 'mars',
      launchedYear: origin - 1, launchedMonth: 0, arrivalYear: origin, arrivalMonth: 0 });
    const arrivals = vi.spyOn(processor, 'reconcileArrivals');
    const work = vi.spyOn(processor, 'processYear');
    queueMercuryMonths(state, 12);
    const pending = state.serialise();
    TestBed.resetTestingModule();
    TestBed.tick();
    expect(arrivals).not.toHaveBeenCalled();
    expect(work).not.toHaveBeenCalled();
    expect(state.serialise()).toEqual(pending);
    state.advanceYear();
    TestBed.tick();
    expect(state.mercuryResources()).toEqual(pending.mercuryResources);
    expect(state.mercuryComponentDeliveries()).toEqual(pending.mercuryComponentDeliveries);
    expect(work).not.toHaveBeenCalled();
  });
});