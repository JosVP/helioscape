import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryComponentDelivery } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { processColonizationYear } from './colonization/colonization-year-processor';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
import { queueMercuryMonths, drainMercuryMonths, setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Mercury 05A prerequisite callback stress (fixed external inputs)', () => {
  for (const transit of [0, 3]) {
    it(`unit, coalesced and direct historical processing agree with transit ${transit}`, () => {
      function run(mode: 'unit' | 'coalesced' | 'direct') {
        const { state, saved, origin, processor } = setupMercuryYear(transit);
        state.hydrate({ ...structuredClone(saved), mercuryComponentDeliveries: [
          { id: 'origin', componentId: 'atmosphericCatalystShip', targetPlanet: 'mars',
            launchedYear: origin - 2, launchedMonth: 0, arrivalYear: origin, arrivalMonth: 0 },
          { id: 'future', componentId: 'skyhook', targetPlanet: 'mars',
            launchedYear: origin - 1, launchedMonth: 0, arrivalYear: origin + 3, arrivalMonth: 0 },
        ] });
        const launched: MercuryComponentDelivery[] = [];
        const add = state.addMercuryComponentDelivery.bind(state);
        vi.spyOn(state, 'addMercuryComponentDelivery').mockImplementation(delivery => {
          launched.push(structuredClone(delivery));
          add(delivery);
        });
        const facts: boolean[] = [];
        const credit = state.updateMercuryResources.bind(state);
        const resources = vi.spyOn(state, 'updateMercuryResources').mockImplementation(delta => {
          facts.push(state.earthFlags()[completedInfrastructureFlag('mars', 'skyhook')] === true);
          credit(delta);
        });
        const events = vi.spyOn(TestBed.inject(EventBusService).mercuryBuildCompleted$, 'next');
        if (mode === 'direct') {
          for (let index = 0; index < 7; index += 1) state.advanceYear();
          processor.reconcileArrivals(origin, 0);
          for (let index = 1; index <= 7; index += 1) {
            for (let month = 1; month <= 12; month += 1) {
              processor.processMonth(origin + index - 1, month);
            }
            processor.processYear(origin + index);
            processColonizationYear(state, TestBed.inject(DataService), TestBed.inject(DebugService),
              TestBed.inject(EventBusService), origin + index, state.terraforming(),
              state.europaState(), state.completedTechs());
            expect(state.gameYear()).toBe(origin + 7);
          }
        } else {
          TestBed.tick();
          for (let index = 0; index < 7; index += 1) {
            queueMercuryMonths(state, 12);
            if (mode === 'unit') drainMercuryMonths();
          }
          if (mode === 'coalesced') drainMercuryMonths();
        }
        expect(facts).toEqual([false, false, true, true, true, true, true]);
        expect(launched.map(row => [row.componentId, row.launchedYear, row.arrivalYear])).toEqual([
          ['odn', origin + 1, origin + 1 + transit],
          ['bioreactor', origin + 3, origin + 3 + transit],
          ['precipitationEngine', origin + 4, origin + 4 + transit],
        ]);
        expect(events.mock.calls.map(call => call[0]).sort()).toEqual([
          'atmosphericCatalystShip', 'bioreactor', 'miner', 'odn', 'precipitationEngine', 'skyhook',
        ].sort());
        expect(resources).toHaveBeenCalledTimes(7);
        expect(resources.mock.calls.every(([delta]) => Object.values(delta).every(value => value >= 0)))
          .toBe(true); // Prepaid work must not debit stock again.
        expect(state.mercuryResources()).toEqual({ commonOre: 147, rareMetals: 100, polarVolatiles: 100 });
        expect(state.mercuryMiners()).toEqual({ poolCount: 1, assignments: { mine_z1_a: 1 } });
        expect(state.mercuryBuildQueue()).toEqual([]);
        expect(state.mercuryComponentDeliveries()).toEqual([]);
        const result = { state: state.serialise(), launched, facts, events: events.mock.calls };
        if (mode !== 'direct') {
          TestBed.tick();
          expect(resources).toHaveBeenCalledTimes(7);
          expect(events).toHaveBeenCalledTimes(6);
        }
        // Direct processing is not combined with the effect owner: no duplicate elapsed owner.
        TestBed.resetTestingModule();
        vi.restoreAllMocks();
        return result;
      }
      const unit = run('unit');
      expect(run('coalesced')).toEqual(unit);
      expect(run('direct')).toEqual(unit);
    });
  }

  it('a synchronous audio failure leaves arrival retired and stops annual work without regrant on retry', () => {
    const { state, origin, processor } = setupMercuryYear();
    state.addMercuryComponentDelivery({ id: 'due', componentId: 'odn', targetPlanet: 'mars',
       launchedYear: origin - 1, launchedMonth: 0, arrivalYear: origin, arrivalMonth: 0 });
    const before = state.serialise();
    const events = vi.spyOn(TestBed.inject(EventBusService).mercuryBuildCompleted$, 'next');
    const audio = TestBed.inject(AudioService);
    vi.spyOn(audio, 'isInitialised').mockReturnValue(true);
    const error = new Error('audio unavailable');
    const play = vi.fn(() => { throw error; });
    // Shared fixture replaces AudioService with a minimal uninitialised collaborator.
    Object.defineProperty(audio, 'playSfx', { configurable: true, value: play });
    const credit = vi.spyOn(state, 'updateMercuryResources');
    const remove = vi.spyOn(state, 'removeMercuryComponentDelivery');
    const apply = vi.spyOn(state, 'applyComponentArrival');
    expect(() => processor.processMonth(origin, 1)).toThrow(error);
    expect(state.earthFlags()[completedInfrastructureFlag('mars', 'odn')]).toBe(true);
    expect(events).toHaveBeenCalledExactlyOnceWith('odn');
    expect(play).toHaveBeenCalledExactlyOnceWith('mercury_build_complete');
    expect(events.mock.invocationCallOrder[0]).toBeLessThan(play.mock.invocationCallOrder[0]);
    expect(remove).toHaveBeenCalledExactlyOnceWith('due');
    expect(remove.mock.invocationCallOrder[0]).toBeLessThan(events.mock.invocationCallOrder[0]);
    expect(credit).not.toHaveBeenCalled();
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    expect(state.mercuryBuildings()).toEqual(before.mercuryBuildings);
    expect(state.mercuryMiners()).toEqual(before.mercuryMiners);
    expect(state.mercuryBuildQueue()).toEqual(before.mercuryBuildQueue);
    expect(state.gameYear()).toBe(origin);
    processor.processMonth(origin, 2);
    expect(apply).toHaveBeenCalledExactlyOnceWith('mars', 'odn');
    expect(events).toHaveBeenCalledTimes(1);
    expect(play).toHaveBeenCalledTimes(1);
    // The execution guard releases after notification failure; the next month can progress work.
    expect(credit).not.toHaveBeenCalled();
  });

  it('miner audio failure follows one committed grant and retired head; retry cannot retrain it', () => {
    const { state, saved, origin, processor } = setupMercuryYear();
    const miner = { id: 'stress-miner', componentId: 'miner', targetPlanet: 'mercury' as const,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 1 };
    state.hydrate({ ...structuredClone(saved), mercuryBuildQueue: [miner, saved.mercuryBuildQueue[0]] });
    const audio = TestBed.inject(AudioService);
    vi.spyOn(audio, 'isInitialised').mockReturnValue(true);
    const error = new Error('miner completion audio unavailable');
    Object.defineProperty(audio, 'playSfx', { configurable: true,
      value: vi.fn(() => { throw error; }) });
    const events = vi.spyOn(TestBed.inject(EventBusService).mercuryBuildCompleted$, 'next');
    const shift = vi.spyOn(state, 'shiftMercuryBuildQueue');
    const credit = vi.spyOn(state, 'updateMercuryResources');
    const grant = vi.spyOn(state, 'addMinerToPool');
    for (let month = 1; month < 12; month += 1) processor.processMonth(origin, month);
    expect(() => processor.processMonth(origin, 12)).toThrow(error);
    expect(events).toHaveBeenCalledExactlyOnceWith('miner');
    expect(state.mercuryMiners()).toEqual({ poolCount: 1, assignments: { mine_z1_a: 1 } });
    expect(state.mercuryResources().commonOre).toBe(100);
    expect(credit).not.toHaveBeenCalled();
    expect(state.mercuryBuildings()[0]?.commissionedYear).toBe(origin + 1);
    expect(state.mercuryBuildings()[1]?.buildProgressYears).toBe(2);
    expect(shift).toHaveBeenCalledTimes(1);
    expect(shift.mock.invocationCallOrder[0]).toBeLessThan(events.mock.invocationCallOrder[0]);
    expect(state.mercuryBuildQueue()).toEqual([saved.mercuryBuildQueue[0]]);
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    expect(state.gameYear()).toBe(origin);
    processor.processYear(origin + 1);
    // Annual credit follows the committed monthly completion; retry cannot grant the miner again.
    expect(grant.mock.calls).toEqual([[1], [1]]);
    expect(credit).toHaveBeenCalledTimes(1);
    expect(state.mercuryMiners().poolCount).toBe(1);
    expect(events).toHaveBeenCalledTimes(1);
    expect(state.mercuryBuildQueue()).toEqual([saved.mercuryBuildQueue[0]]);
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    expect(state.mercuryResources().commonOre).toBe(105);
  });
});