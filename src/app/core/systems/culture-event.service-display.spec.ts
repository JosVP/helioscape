import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  makeCultureEvent,
  makeCultureEventEntry,
  currentAction,
  setup,
} from './culture-event.service.spec-helpers';
import type { CultureEventChoice } from '@app/core/models';

describe('CultureEventService triggers', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

  describe('_displayEvent — missing event definition', () => {
    it('does not set _currentEntry when event definition is missing from DataService', () => {
      // empty events list — no definitions
      const { service, gameState } = setup({ gameYear: 2040, queue: [] }, []);

      // Directly inject an entry with an unknown id into the queue
      gameState._setQueue([makeCultureEventEntry({ eventId: 'ce_ghost' })]);
      // Try to show it
      service.showNextEvent();

      expect(service.isDisplayingEvent()).toBe(false);
      expect(service.currentEvent()).toBeNull();
      expect(gameState.recordEventHistory).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // currentEvent computed — resolves full definition
  // -------------------------------------------------------------------------

  describe('currentEvent computed', () => {
    it('returns null when nothing is displaying', () => {
      const { service } = setup({}, []);
      expect(service.currentEvent()).toBeNull();
    });

    it('returns the full CultureEvent when an entry is displaying', () => {
      const event = makeCultureEvent({ id: 'ce_a', title: 'Hello World' });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup({ queue: [entry] }, [event]);

      gameState._setQueue([entry]);
      service.showEvent(entry.eventId);

      expect(service.currentEvent()).toEqual(event);
    });
  });

  // -------------------------------------------------------------------------
  // applyChoice
  // -------------------------------------------------------------------------

  describe('applyChoice', () => {
    function makeChoice(tag: 'naturalist' | 'architect' | ''): CultureEventChoice {
      return { id: 'c1', label: 'Test', tag, effects: [] };
    }

    it('calls incrementNaturalist and closes when tag is naturalist', () => {
      const event = makeCultureEvent({ id: 'ce_a', choices: [makeChoice('naturalist')] });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup({ gameYear: 2040, queue: [entry] }, [event]);
      const incrementNaturalistSpy = vi.spyOn(gameState, 'incrementNaturalist' as never);

      service.showEvent(entry.eventId);
      service.applyChoice(makeChoice('naturalist'), currentAction(service));

      expect(incrementNaturalistSpy).toHaveBeenCalledOnce();
      expect(gameState.removeEventFromQueue).toHaveBeenCalledWith('ce_a');
      expect(service.isDisplayingEvent()).toBe(false);
    });

    it('calls incrementArchitect and closes when tag is architect', () => {
      const event = makeCultureEvent({ id: 'ce_a', choices: [makeChoice('architect')] });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup({ gameYear: 2040, queue: [entry] }, [event]);
      const incrementArchitectSpy = vi.spyOn(gameState, 'incrementArchitect' as never);

      service.showEvent(entry.eventId);
      service.applyChoice(makeChoice('architect'), currentAction(service));

      expect(incrementArchitectSpy).toHaveBeenCalledOnce();
      expect(gameState.removeEventFromQueue).toHaveBeenCalledWith('ce_a');
      expect(service.isDisplayingEvent()).toBe(false);
    });

    it('calls neither increment when tag is empty string and still closes', () => {
      const event = makeCultureEvent({ id: 'ce_a', choices: [makeChoice('')] });
      const entry = makeCultureEventEntry({ eventId: 'ce_a' });
      const { service, gameState } = setup({ gameYear: 2040, queue: [entry] }, [event]);
      const incrementNaturalistSpy = vi.spyOn(gameState, 'incrementNaturalist' as never);
      const incrementArchitectSpy = vi.spyOn(gameState, 'incrementArchitect' as never);

      service.showEvent(entry.eventId);
      service.applyChoice(makeChoice(''), currentAction(service));

      expect(incrementNaturalistSpy).not.toHaveBeenCalled();
      expect(incrementArchitectSpy).not.toHaveBeenCalled();
      expect(gameState.removeEventFromQueue).toHaveBeenCalledWith('ce_a');
    });

    it('routes the Venus launch-window commit choice through TerraformingService', () => {
      const event = makeCultureEvent({
        id: 'ce_venus_launch_window',
        choices: [{ id: 'ce_vlw_commit', label: 'Crash Europa into Venus', tag: 'architect', effects: [] }],
      });
      const entry = makeCultureEventEntry({ eventId: 'ce_venus_launch_window' });
      const { service, terraformingService } = setup({ gameYear: 2040, queue: [entry] }, [event]);

      service.showEvent(entry.eventId);
      service.applyChoice(event.choices[0], currentAction(service));

      expect(terraformingService.commitVenusOpeningDecision).toHaveBeenCalledWith('europa_impact');
    });

    it('removes stale duplicate Venus launch-window entries after resolving the choice', () => {
      const event = makeCultureEvent({
        id: 'ce_venus_launch_window',
        pauseGame: true,
        choices: [{ id: 'ce_vlw_pass', label: 'Do nothing', tag: '', effects: [] }],
      });
      const entry = makeCultureEventEntry({ eventId: 'ce_venus_launch_window' });
      const duplicate = makeCultureEventEntry({
        eventId: 'ce_venus_launch_window',
        queuedAtYear: 2041,
      });
      const { service, gameState, terraformingService, gameLoop } = setup(
        { gameYear: 2040, queue: [entry, duplicate] },
        [event],
      );

      service.showEvent(entry.eventId);
      expect(gameLoop.pauseFor).toHaveBeenCalledExactlyOnceWith('culture-event');
      expect(gameState.isPaused()).toBe(true);
      service.applyChoice(event.choices[0], currentAction(service));

      expect(terraformingService.commitVenusOpeningDecision).toHaveBeenCalledWith('wild');
      expect(gameState.cultureEventQueue()).toEqual([]);
      expect(gameLoop.resumeFor).toHaveBeenCalledExactlyOnceWith('culture-event');
      expect(gameState.isPaused()).toBe(false);
    });
  });

  describe('Europa impact close handling', () => {
    it('unlocks Venus cooling only after the impact event is closed', () => {
      const event = makeCultureEvent({
        id: 'ce_venus_europa_impact',
        pauseGame: true,
        priority: true,
      });
      const entry = makeCultureEventEntry({
        eventId: 'ce_venus_europa_impact',
        priority: true,
      });
      const { service, terraformingService, gameState, gameLoop } = setup({ queue: [entry] }, [event]);

      service.showEvent(entry.eventId);
      expect(gameLoop.pauseFor).toHaveBeenCalledExactlyOnceWith('culture-event');
      expect(gameState.isPaused()).toBe(true);
      service.closeCurrentEvent(currentAction(service));

      expect(terraformingService.unlockVenusCoolingAfterEuropaImpactReveal).toHaveBeenCalledOnce();
      expect(gameLoop.resumeFor).toHaveBeenCalledExactlyOnceWith('culture-event');
      expect(gameState.isPaused()).toBe(false);
    });
  });
});
