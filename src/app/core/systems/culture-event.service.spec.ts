import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  makeCultureEvent,
  makeCultureEventEntry,
  setup,
} from './culture-event.service.spec-helpers';
import type { CultureEventEntry, EuropaState } from '@app/core/models';

describe('CultureEventService', () => {
  beforeEach(() => TestBed.resetTestingModule());
  describe('queueEvent (normal, non-priority)', () => {
    it('adds entry to back of queue when no event is currently displaying', () => {
      const event = makeCultureEvent({
        id: 'ce_a',
        choices: [{ id: 'c1', label: 'Continue', tag: '', effects: [] }],
      });
      const { service, gameState } = setup({ gameYear: 2040 }, [event]);

      service.queueEvent('ce_a');

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_a', priority: false, wasInterrupted: false }),
      );
    });

    it('does not call addToEventQueue when eventId is unknown', () => {
      const { service, gameState } = setup({}, []);

      service.queueEvent('ce_nonexistent');

      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });

    it('shows the event immediately when queue was empty and nothing is displaying', () => {
      const event = makeCultureEvent({
        id: 'ce_a',
        choices: [{ id: 'c1', label: 'Continue', tag: '', effects: [] }],
      });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup({ gameYear: 2040, queue: [] }, [event]);

      // Simulate GameStateService adding to queue when addToEventQueue is called
      gameState.addToEventQueue.mockImplementation((e: CultureEventEntry) => {
        gameState._setQueue([e]);
      });

      service.queueEvent('ce_a');

      expect(service.currentEvent()).toEqual(event);
      expect(service.isDisplayingEvent()).toBe(true);
    });

    it('does not show next when something is already displaying', () => {
      const eventA = makeCultureEvent({ id: 'ce_a' });
      const eventB = makeCultureEvent({ id: 'ce_b' });
      // Simulate ce_a already in queue and displaying
      const existingEntry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup(
        { gameYear: 2040, queue: [existingEntry] },
        [eventA, eventB],
      );

      // Manually display ce_a so _currentEntry is set
      gameState.addToEventQueue.mockImplementation(() => {});
      // Force first display
      gameState._setQueue([existingEntry]);
      (service as any)._displayEvent(existingEntry);

      // The service should now be displaying ce_a
      // Queue ce_b — it should NOT jump to front
      service.queueEvent('ce_b');
      expect(service.currentEvent()?.id).toBe('ce_a');
    });

    it('auto-shows text-only events marked for modal presentation', () => {
      const event = makeCultureEvent({ id: 'ce_modal', presentation: 'modal', choices: [] });
      const { service, gameState } = setup({ gameYear: 2040, queue: [] }, [event]);

      gameState.addToEventQueue.mockImplementation((e: CultureEventEntry) => {
        gameState._setQueue([e]);
      });

      service.queueEvent('ce_modal');

      expect(service.currentEvent()).toEqual(event);
      expect(service.isDisplayingEvent()).toBe(true);
    });

    it('leaves text-only notification events out of the current modal', () => {
      const event = makeCultureEvent({ id: 'ce_notice', presentation: 'notification', choices: [] });
      const { service, gameState } = setup({ gameYear: 2040, queue: [] }, [event]);

      gameState.addToEventQueue.mockImplementation((e: CultureEventEntry) => {
        gameState._setQueue([e]);
      });

      service.queueEvent('ce_notice');

      expect(service.currentEvent()).toBeNull();
      expect(service.notificationQueue().map((entry) => entry.eventId)).toEqual(['ce_notice']);
    });

    it('does not queue duplicate events already in history or queue', () => {
      const event = makeCultureEvent({ id: 'ce_a' });
      const { service, gameState } = setup(
        { history: [{ eventId: 'ce_a', year: 2040, planetContext: '' }] },
        [event],
      );

      service.queueEvent('ce_a');

      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });
  });

  describe('cultureEventRequested$', () => {
    it('queues requested events through the normal queueEvent route', () => {
      const event = makeCultureEvent({ id: 'ce_requested' });
      const { gameState, eventBus } = setup({ gameYear: 2040 }, [event]);

      eventBus.cultureEventRequested$.next({ eventId: 'ce_requested' });

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_requested', priority: false }),
      );
    });
  });

  // -------------------------------------------------------------------------
  // queueEvent — priority path
  // -------------------------------------------------------------------------

  describe('queueEvent (priority)', () => {
    it('calls addPriorityEvent and displays the new event immediately', () => {
      const priorityEvent = makeCultureEvent({ id: 'ce_priority', priority: true });
      const { service, gameState } = setup({ gameYear: 2050 }, [priorityEvent]);

      // Simulate addPriorityEvent placing it at front of queue
      gameState.addPriorityEvent.mockImplementation((_eventId: string, _year: number) => {
        gameState._setQueue([makeCultureEventEntry({ eventId: 'ce_priority', priority: true })]);
      });

      service.queueEvent('ce_priority', true);

      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_priority', 2050);
      expect(service.currentEvent()?.id).toBe('ce_priority');
      expect(service.isDisplayingEvent()).toBe(true);
    });

    it('flags displaced event as wasInterrupted via GameStateService', () => {
      const normalEvent = makeCultureEvent({ id: 'ce_normal' });
      const priorityEvent = makeCultureEvent({ id: 'ce_priority', priority: true });
      const normalEntry = makeCultureEventEntry({ eventId: 'ce_normal' });

      const { service, gameState } = setup(
        { gameYear: 2050, queue: [normalEntry] },
        [normalEvent, priorityEvent],
      );

      // Display the normal event first
      gameState._setQueue([normalEntry]);
      TestBed.flushEffects();

      // Now queue a priority event — GameStateService.addPriorityEvent handles the
      // wasInterrupted flag; verify it was called
      service.queueEvent('ce_priority', true);

      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_priority', 2050);
    });
  });

  // -------------------------------------------------------------------------
  // closeCurrentEvent
  // -------------------------------------------------------------------------

  describe('closeCurrentEvent', () => {
    it('does nothing when no event is displaying', () => {
      const { service, gameState } = setup({}, []);

      service.closeCurrentEvent();

      expect(gameState.removeEventFromQueue).not.toHaveBeenCalled();
    });

    it('shifts the queue and clears current entry immediately', () => {
      const event = makeCultureEvent({ id: 'ce_a' });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup({ gameYear: 2040, queue: [entry] }, [event]);

      (service as any)._currentEntry.set(entry);

      service.closeCurrentEvent();

      expect(gameState.removeEventFromQueue).toHaveBeenCalledWith('ce_a');
      expect(service.isDisplayingEvent()).toBe(false);
      expect(service.currentEvent()).toBeNull();
    });

    it('passes BREATHER_MS delay to setTimeout for normal events', () => {
      const event = makeCultureEvent({ id: 'ce_a' });
      const entry = makeCultureEventEntry({ eventId: 'ce_a', wasInterrupted: false });
      const { service } = setup({ gameYear: 2040, queue: [entry] }, [event]);
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

      (service as any)._currentEntry.set(entry);
      service.closeCurrentEvent();

      const calls = setTimeoutSpy.mock.calls;
      expect(calls.some(([, delay]) => delay === 1500)).toBe(true);

      setTimeoutSpy.mockRestore();
    });

    it('passes INTERRUPTED_BREATHER_MS delay to setTimeout for interrupted events', () => {
      const event = makeCultureEvent({ id: 'ce_a' });
      const entry = makeCultureEventEntry({ eventId: 'ce_a', wasInterrupted: true });
      const { service } = setup({ gameYear: 2040, queue: [entry] }, [event]);
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

      (service as any)._currentEntry.set(entry);
      service.closeCurrentEvent();

      const calls = setTimeoutSpy.mock.calls;
      expect(calls.some(([, delay]) => delay === 750)).toBe(true);

      setTimeoutSpy.mockRestore();
    });
  });

  // -------------------------------------------------------------------------
  // resumeQueueAfterLoad
  // -------------------------------------------------------------------------

  describe('resumeQueueAfterLoad', () => {
    it('does nothing when queue is empty', () => {
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const { service } = setup({ queue: [] }, []);

      service.resumeQueueAfterLoad();

      // No timer should be scheduled for _tryShowNext
      expect(setTimeoutSpy.mock.calls.some(([, delay]) => delay === 1500)).toBe(false);
      expect(service.isDisplayingEvent()).toBe(false);

      setTimeoutSpy.mockRestore();
    });

    it('schedules _tryShowNext after BREATHER_MS when queue is non-empty', () => {
      const event = makeCultureEvent({ id: 'ce_a' });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const { service, gameState } = setup({ queue: [entry] }, [event]);

      gameState._setQueue([entry]);
      service.resumeQueueAfterLoad();

      expect(setTimeoutSpy.mock.calls.some(([, delay]) => delay === 1500)).toBe(true);

      setTimeoutSpy.mockRestore();
    });
  });

  // -------------------------------------------------------------------------
  // _isAlreadyFired guard — deduplication
  // -------------------------------------------------------------------------

  describe('deduplication guard', () => {
    it('does not re-queue a year_reached event on a second year tick with same year', () => {
      const event = makeCultureEvent({
        id: 'ce_year',
        trigger: { type: 'year_reached', year: 2040 },
      });
      const { service, gameState } = setup({ gameYear: 2040 }, [event]);

      gameState.addToEventQueue.mockImplementation((e: CultureEventEntry) => {
        gameState._setQueue([e]);
        // simulate history recording
        gameState._setHistory([{ eventId: e.eventId, year: 2040, planetContext: '' }]);
      });

      TestBed.flushEffects(); // triggers year effect → _checkYearTriggers(2040)

      const callCountAfterFirst = (gameState.addToEventQueue as ReturnType<typeof vi.fn>).mock.calls.length;

      // Simulate same year tick again (shouldn't happen in practice but tests guard)
      gameState._setYear(2040);
      TestBed.flushEffects();

      expect(gameState.addToEventQueue).toHaveBeenCalledTimes(callCountAfterFirst);
    });

    it('does not re-queue a dyson event once it is in history', () => {
      const event = makeCultureEvent({
        id: 'ce_dyson_10',
        trigger: { type: 'dyson_percent_reached', percent: 10 },
      });
      const { service, gameState } = setup({ dysonCoveragePercent: 0 }, [event]);

      gameState.addToEventQueue.mockImplementation((e: CultureEventEntry) => {
        gameState._setQueue([e]);
        gameState._setHistory([{ eventId: e.eventId, year: 2040, planetContext: '' }]);
      });

      // First threshold crossing
      gameState._setDysonCoverage(10);
      TestBed.flushEffects();

      const callCountAfterFirst = (gameState.addToEventQueue as ReturnType<typeof vi.fn>).mock.calls.length;

      // Coverage increases further — should not re-fire
      gameState._setDysonCoverage(15);
      TestBed.flushEffects();

      expect(gameState.addToEventQueue).toHaveBeenCalledTimes(callCountAfterFirst);
    });
  });

  // -------------------------------------------------------------------------
  // Trigger checkers — EventBus
  // -------------------------------------------------------------------------

});
