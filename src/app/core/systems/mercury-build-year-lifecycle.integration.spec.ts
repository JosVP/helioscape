import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioService } from '@app/core/services/audio.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
import { advanceMercuryMonths, mercurySnapshotAtYear, setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Mercury real owner timeline lifecycle', () => {
  it('does not credit or fabricate on initial, same-year or older-year replacement', () => {
    const { state, saved, origin, processor } = setupMercuryYear();
    const work = vi.spyOn(processor, 'processYear');
    TestBed.tick();
    expect(state.serialise()).toEqual(saved);
    for (const year of [origin, origin - 5, origin - 5]) {
      state.hydrate(mercurySnapshotAtYear(saved, year));
      TestBed.tick();
      expect(state.mercuryResources()).toEqual(saved.mercuryResources);
      expect(state.mercuryBuildQueue()).toEqual(saved.mercuryBuildQueue);
      expect(state.mercuryBuildings()).toEqual(saved.mercuryBuildings);
    }
    expect(work).not.toHaveBeenCalled();
    state.advanceYear();
    TestBed.tick();
    expect(work).toHaveBeenCalledExactlyOnceWith(origin - 4);
  });

  it('retains a tick before first flush, without an initial credit', () => {
    const { state, origin, processor } = setupMercuryYear();
    const arrivals = vi.spyOn(processor, 'reconcileArrivals');
    const credit = vi.spyOn(state, 'updateMercuryResources');
    advanceMercuryMonths(state, 12);
    // Annual arrival reconciliation is internal to the guarded processYear call.
    expect(arrivals.mock.calls).toEqual([[origin, 0]]);
    expect(credit).toHaveBeenCalledTimes(1);
    expect(state.mercuryResources().commonOre).toBe(105);
  });

  it('adopts hydration origin then retains ticks even after same/older-year loads', () => {
    const { state, saved, origin, processor } = setupMercuryYear();
    TestBed.tick();
    const arrivals = vi.spyOn(processor, 'reconcileArrivals');
    for (const year of [origin, origin - 3, origin - 3]) {
      arrivals.mockClear();
      state.hydrate(mercurySnapshotAtYear(saved, year));
      advanceMercuryMonths(state, 12);
      expect(arrivals.mock.calls).toEqual([[year, 0]]);
      expect(state.mercuryResources().commonOre).toBe(105);
      expect(state.mercuryBuildings()[0]?.commissionedYear).toBe(year + 1);
    }
  });

  it('reconciles loaded zero-transit due deliveries at origin without prepaid work', () => {
    const { state, saved, origin, processor } = setupMercuryYear(0);
    const work = vi.spyOn(processor, 'processYear');
    state.hydrate({ ...saved, mercuryComponentDeliveries: [{ id: 'due', componentId: 'odn',
       targetPlanet: 'mars', launchedYear: origin, launchedMonth: 0, arrivalYear: origin, arrivalMonth: 0 }] });
    TestBed.tick();
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    expect(state.earthFlags()[completedInfrastructureFlag('mars', 'odn')]).toBe(true);
    expect(work).not.toHaveBeenCalled();
    expect(state.mercuryBuildQueue()).toEqual(saved.mercuryBuildQueue);
    expect(state.mercuryResources()).toEqual(saved.mercuryResources);
  });

  it('same-year reset has no work, next tick processes once, destruction stops the owner', () => {
    const { state, origin, processor } = setupMercuryYear();
    TestBed.tick();
    const work = vi.spyOn(processor, 'processYear');
    state.reset();
    TestBed.tick();
    expect(work).not.toHaveBeenCalled();
    advanceMercuryMonths(state, 12);
    expect(work).toHaveBeenCalledExactlyOnceWith(origin + 1);
    TestBed.tick();
    expect(work).toHaveBeenCalledTimes(1);
    TestBed.resetTestingModule();
    state.advanceYear();
    TestBed.tick();
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('miner callback hydrate sees retired head and cannot shift replacement work or play old audio', () => {
    const { state, saved, origin, processor } = setupMercuryYear();
    state.hydrate({ ...structuredClone(saved), mercuryBuildQueue: [
      { id: 'lifecycle-miner', componentId: 'miner', targetPlanet: 'mercury',
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        progressYears: 0, totalYears: 1 },
    ] });
    const audio = TestBed.inject(AudioService);
    const initialised = vi.spyOn(audio, 'isInitialised').mockReturnValue(true);
    const replacement = { ...structuredClone(saved), gameYear: 2050 };
    const events: string[] = [];
    const subscription = TestBed.inject(EventBusService).mercuryBuildCompleted$.subscribe(id => {
      events.push(id);
      expect(state.mercuryBuildQueue()).toEqual([]);
      expect(state.mercuryMiners().poolCount).toBe(1);
      state.hydrate(replacement);
    });
    for (let month = 1; month <= 12; month += 1) processor.processMonth(origin, month);
    subscription.unsubscribe();
    expect(events).toEqual(['miner']);
    expect(initialised).not.toHaveBeenCalled();
    expect(state.serialise()).toEqual(replacement);
    TestBed.tick();
    expect(state.serialise()).toEqual(replacement);
    advanceMercuryMonths(state, 12);
    expect(state.mercuryBuildQueue()[0]?.componentId).toBe('miner');
    expect(state.mercuryComponentDeliveries()[0]?.launchedYear).toBe(2051);
  });
});