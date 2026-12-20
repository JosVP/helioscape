import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CultureEvent } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { enqueueCultureOccurrence } from '@app/core/services/game-state/culture-queue.reducer';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { entry, setup } from './culture-event-live.spec-fixtures';
import { currentAction, makeCultureEvent } from './culture-event.service.spec-helpers';
import { INTERRUPTED_CULTURE_EVENT_INTERVAL_MS } from './culture-event-timing';

function setupEvents(events: CultureEvent[]) {
  const live = setup();
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getAllCultureEvents').mockReturnValue(events);
  vi.spyOn(data, 'getCultureEvent').mockImplementation(id => events.find(event => event.id === id));
  const service = live.connect();
  TestBed.inject(SimulationYearCoordinatorService).activate();
  return { ...live, service };
}

describe('culture reviewer regressions', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

  it.each([undefined, 'queue_interval'] as const)(
    'abandons remaining tech matches after first display hydrates, second delay %s', triggerDelay => {
      const events = ['first', 'second'].map((id, index) => makeCultureEvent({ id, presentation: 'modal',
        trigger: { type: 'tech_completed', techId: 'tech' }, triggerDelay: index === 1 ? triggerDelay : undefined }));
      const { state, bus, service, gameLoop } = setupEvents(events);
      TestBed.flushEffects();
      const displayed = vi.fn(() => state.hydrate(currentSaveFixture()));
      bus.cultureEventTriggered$.subscribe(displayed);
      bus.techUnlocked$.next({ planetId: 'earth', nodeId: 'tech' });
      expect(displayed).toHaveBeenCalledExactlyOnceWith('first');
      expect(state.cultureEventQueue()).toEqual([]);
      expect(state.cultureEventHistory()).toEqual([]);
      expect(gameLoop.scheduleRealTimeTask).not.toHaveBeenCalled();
      TestBed.flushEffects();
      expect(service.currentOccurrence()).toBeNull();
      expect(state.cultureEventQueue()).toEqual([]);
    });

  it('does not check a loaded Europa mission against the replaced campaign year', () => {
    const events = ['first', 'second'].map(id => makeCultureEvent({ id, presentation: 'modal',
      trigger: { type: 'year_reached', year: 2085 } }));
    events.push(makeCultureEvent({ id: 'ce_europa_warning', trigger: { type: 'scripted' } }));
    const { state, bus, service } = setupEvents(events);
    state.hydrate({ ...currentSaveFixture(), gameYear: 2084 });
    TestBed.flushEffects();
    const displayed = vi.fn(() => state.hydrate({ ...currentSaveFixture(), gameYear: 2050,
      europaState: { missionAuthorised: true, impactYear: 2100, impacted: false,
        lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 } }));
    bus.cultureEventTriggered$.subscribe(displayed);
    state.advanceYear();
    TestBed.flushEffects();
    expect(displayed).toHaveBeenCalledExactlyOnceWith('first');
    expect(state.gameYear()).toBe(2050);
    expect(state.cultureEventQueue()).toEqual([]);
    expect(service.currentOccurrence()).toBeNull();
  });

  it.each(['global', 'settlement'] as const)(
    'marks displayed modal B, not earlier notification A, for %s priority C', kind => {
      const events = ['A', 'B', 'C'].map(id => makeCultureEvent({ id,
        trigger: { type: 'scripted' }, presentation: id === 'A' ? 'notification' : 'modal' }));
      const { state, service, gameLoop } = setupEvents(events);
      service.queueEvent('A');
      service.queueEvent('B');
      expect(service.currentOccurrence()?.occurrenceId).toBe('B');
      if (kind === 'global') service.queueEvent('C', true);
      else service.queueOccurrence({ ...entry('C', 'C'), priority: true });
      expect(state.cultureEventQueue().map(item => [item.eventId, item.wasInterrupted]))
        .toEqual([['C', false], ['A', false], ['B', true]]);
      service.closeCurrentEvent(currentAction(service));
      const saved = state.serialise();
      state.hydrate(saved);
      service.showNextEvent();
      expect(service.currentOccurrence()).toEqual(saved.cultureEventQueue.find(item => item.eventId === 'B'));
      expect(service.currentOccurrence()?.wasInterrupted).toBe(true);
      service.closeCurrentEvent(currentAction(service));
      expect(gameLoop.scheduleRealTimeTask).toHaveBeenLastCalledWith(
        INTERRUPTED_CULTURE_EVENT_INTERVAL_MS, expect.any(Function));
      expect(state.cultureEventQueue().map(item => [item.eventId, item.wasInterrupted])).toEqual([['A', false]]);
    });

  it('does not infer an interrupted head for non-displaying durable priority enqueue', () => {
    const queue = [entry('A'), entry('B')];
    const priority = { ...entry('C'), priority: true };
    const result = enqueueCultureOccurrence(queue, [], priority);
    expect(result.map(item => item.wasInterrupted)).toEqual([false, false, false]);
    expect(queue.map(item => item.wasInterrupted)).toEqual([false, false]);
  });
});