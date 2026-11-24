import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  makeCultureEvent,
  makeCultureEventEntry,
  setup,
} from './culture-event.service.spec-helpers';
import type { CultureEventEntry } from '@app/core/models';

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
      service.showEvent(existingEntry.occurrenceId);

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
        { history: [{ eventId: 'ce_a', occurrenceId: 'ce_a', context: { kind: 'global' }, year: 2040, resolved: true }] },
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

      eventBus.cultureEventRequested$.next({ eventId: 'ce_requested', occurrenceId: 'ce_requested', context: { kind: 'global' } });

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

      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_priority', 2050, null);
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
      service.showEvent(normalEntry.occurrenceId);

      // Now queue a priority event — GameStateService.addPriorityEvent handles the
      // wasInterrupted flag; verify it was called
      service.queueEvent('ce_priority', true);

      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_priority', 2050, 'ce_normal');
    });
  });

});
