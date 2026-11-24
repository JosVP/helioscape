import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SerializedGameState } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { makePlanetBioState } from './mercury-build.service.spec-helpers';
import { setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Mercury completion observers see committed work', () => {
  for (const annual of [false, true]) {
    it(`blocks arrival observer public reentry without double batches or production (annual=${annual})`, () => {
      const { state, origin, processor } = setupMercuryYear();
      state.setBioPhases({ mars: makePlanetBioState() });
      state.addMercuryComponentDelivery({ id: 'due', componentId: 'bioreactor', targetPlanet: 'mars',
        launchedYear: origin - 1, arrivalYear: origin });
      const before = state.bioPhases()['mars'].bioreactorBatchesActive;
      const credit = vi.spyOn(state, 'updateMercuryResources');
      const advance = vi.spyOn(state, 'advanceMercuryBuildProgress');
      const observations: string[] = [];
      const subscription = TestBed.inject(EventBusService).mercuryBuildCompleted$.subscribe(id => {
        observations.push(id);
        expect(state.mercuryComponentDeliveries()).toEqual([]);
        expect(state.bioPhases()['mars'].bioreactorBatchesActive).toBe(before + 1);
        processor.reconcileArrivals(origin + 1);
        processor.processYear(origin + 1);
      });
      if (annual) processor.processYear(origin + 1);
      else processor.reconcileArrivals(origin);
      subscription.unsubscribe();
      expect(observations).toEqual(['bioreactor']);
      expect(state.bioPhases()['mars'].bioreactorBatchesActive).toBe(before + 1);
      expect(credit).toHaveBeenCalledTimes(annual ? 1 : 0);
      expect(advance).toHaveBeenCalledTimes(annual ? 1 : 0);
      expect(state.gameYear()).toBe(origin);
    });
  }

  it('retires miner before observers, blocks replay and preserves one-head processing', () => {
    const { state, saved, origin, processor } = setupMercuryYear(0);
    state.hydrate({ ...structuredClone(saved), mercuryBuildQueue: [
      { componentId: 'miner', targetPlanet: 'mercury', progressYears: 0, totalYears: 1 },
      saved.mercuryBuildQueue[0],
    ] });
    const credit = vi.spyOn(state, 'updateMercuryResources');
    const advance = vi.spyOn(state, 'advanceMercuryBuildProgress');
    const grant = vi.spyOn(state, 'addMinerToPool');
    const events: string[] = [];
    const subscription = TestBed.inject(EventBusService).mercuryBuildCompleted$.subscribe(id => {
      events.push(id);
      expect(state.mercuryBuildQueue()).toEqual([saved.mercuryBuildQueue[0]]);
      expect(state.mercuryMiners().poolCount).toBe(1);
      processor.processYear(origin + 1);
      processor.reconcileArrivals(origin + 1);
    });
    processor.processYear(origin + 1);
    subscription.unsubscribe();
    expect(events).toEqual(['miner']);
    // One included refinery miner plus exactly one queued miner.
    expect(grant.mock.calls).toEqual([[1], [1]]);
    expect(credit).toHaveBeenCalledTimes(1);
    expect(advance).toHaveBeenCalledTimes(1);
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    processor.processYear(origin + 2);
    expect(grant).toHaveBeenCalledTimes(2);
    expect(state.mercuryMiners().poolCount).toBe(1);
    expect(state.mercuryComponentDeliveries()[0]?.arrivalYear).toBe(origin + 2);
    expect(events).toEqual(['miner']);
  });

  for (const reset of [false, true]) {
    it(`origin notification replacement aborts snapshot and old elapsed years (reset=${reset})`, () => {
      const { state, saved, origin, processor } = setupMercuryYear();
      for (const [id, componentId] of [['first', 'bioreactor'], ['second', 'odn']]) {
        state.addMercuryComponentDelivery({ id, componentId, targetPlanet: 'mars',
          launchedYear: origin - 1, arrivalYear: origin });
      }
      const work = vi.spyOn(processor, 'processYear');
      const apply = vi.spyOn(state, 'applyComponentArrival');
      const credit = vi.spyOn(state, 'updateMercuryResources');
      const audio = TestBed.inject(AudioService);
      const initialised = vi.spyOn(audio, 'isInitialised').mockReturnValue(true);
      const play = vi.fn();
      Object.defineProperty(audio, 'playSfx', { configurable: true, value: play });
      let replacement: SerializedGameState | undefined;
      const events: string[] = [];
      const subscription = TestBed.inject(EventBusService).mercuryBuildCompleted$.subscribe(id => {
        events.push(id);
        if (id !== 'bioreactor') return;
        expect(state.mercuryComponentDeliveries().map(row => row.id)).toEqual(['second']);
        if (reset) state.reset();
        else state.hydrate({ ...structuredClone(saved), gameYear: 2050,
          mercuryComponentDeliveries: [{ id: 'second', componentId: 'skyhook', targetPlanet: 'mars',
            launchedYear: 2050, arrivalYear: 2060 }] });
        replacement = state.serialise();
      });
      state.advanceYear();
      state.advanceYear();
      TestBed.tick();
      expect(events).toEqual(['bioreactor']);
      expect(apply).toHaveBeenCalledExactlyOnceWith('mars', 'bioreactor');
      expect(work).not.toHaveBeenCalled();
      expect(credit).not.toHaveBeenCalled();
      expect(initialised).not.toHaveBeenCalled();
      expect(play).not.toHaveBeenCalled();
      expect(state.serialise()).toEqual(replacement);
      const nextYear = state.gameYear() + 1;
      state.advanceYear();
      TestBed.tick();
      expect(work).toHaveBeenCalledExactlyOnceWith(nextYear);
      expect(state.gameYear()).toBe(nextYear);
      subscription.unsubscribe();
    });
  }

  it('annual arrival hydration abandons old surface, rates, queue and remaining annual callbacks', () => {
    const { state, saved, origin, processor } = setupMercuryYear();
    TestBed.tick();
    for (const [id, componentId] of [['first', 'bioreactor'], ['second', 'odn']]) {
      state.addMercuryComponentDelivery({ id, componentId, targetPlanet: 'mars',
        launchedYear: origin, arrivalYear: origin + 1 });
    }
    const work = vi.spyOn(processor, 'processYear');
    const credit = vi.spyOn(state, 'updateMercuryResources');
    const advance = vi.spyOn(state, 'advanceMercuryBuildProgress');
    const status = vi.spyOn(state, 'updateBuildingStatus');
    const progress = vi.spyOn(state, 'updateBuildingProgress');
    const events: string[] = [];
    let replacement: SerializedGameState | undefined;
    const subscription = TestBed.inject(EventBusService).mercuryBuildCompleted$.subscribe(id => {
      events.push(id);
      if (id !== 'bioreactor') return;
      state.hydrate({ ...structuredClone(saved), gameYear: 2050,
        mercuryBuildQueue: [{ componentId: 'miner', targetPlanet: 'mercury',
          progressYears: 0, totalYears: 1 }] });
      replacement = state.serialise();
    });
    state.advanceYear();
    state.advanceYear();
    TestBed.tick();
    expect(events).toEqual(['bioreactor']);
    expect(work.mock.calls).toEqual([[origin + 1]]);
    expect(credit).not.toHaveBeenCalled();
    expect(advance).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
    expect(progress).not.toHaveBeenCalled();
    expect(state.serialise()).toEqual(replacement);
    state.advanceYear();
    TestBed.tick();
    expect(work.mock.calls).toEqual([[origin + 1], [2051]]);
    expect(events).toEqual(['bioreactor', 'miner']);
    expect(credit).toHaveBeenCalledTimes(1);
    expect(state.mercuryResources().commonOre).toBe(105);
    expect(state.mercuryBuildings()[0]?.commissionedYear).toBe(2051);
    expect(state.mercuryMiners().poolCount).toBe(1);
    expect(state.mercuryBuildQueue()).toEqual([]);
    subscription.unsubscribe();
  });
});