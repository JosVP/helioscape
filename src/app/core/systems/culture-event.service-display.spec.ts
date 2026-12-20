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

    it('dispatches each authored TechEffect once with the occurrence planet', () => {
      const event = makeCultureEvent({ id: 'ce_a', choices: [{
        id: 'c1', label: 'Test', tag: '', effects: [
          { type: 'set_flag', flag: 'culture_choice_one' },
          { type: 'set_flag', flag: 'culture_choice_two' },
        ],
      }] });
      const entry = makeCultureEventEntry({ eventId: 'ce_a',
        context: { kind: 'planet', planetId: 'mars' } });
      const { service, techTreeService } = setup({ gameYear: 2040, queue: [entry] }, [event]);

      service.showEvent(entry.occurrenceId);
      const action = currentAction(service);
      service.applyChoice(event.choices[0], action);
      service.applyChoice(event.choices[0], action);

      expect(techTreeService.applyEffects).toHaveBeenCalledTimes(2);
      expect(techTreeService.applyEffects).toHaveBeenNthCalledWith(1,
        [{ type: 'set_flag', flag: 'culture_choice_one' }], 'mars');
      expect(techTreeService.applyEffects).toHaveBeenNthCalledWith(2,
        [{ type: 'set_flag', flag: 'culture_choice_two' }], 'mars');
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

    it('keeps the launch window open when the impact becomes unaffordable', () => {
      const event = makeCultureEvent({ id: 'ce_venus_launch_window',
        choices: [{ id: 'ce_vlw_commit', label: 'Impact', tag: '', effects: [] }] });
      const entry = makeCultureEventEntry({ eventId: event.id });
      const { service, gameState, terraformingService } = setup({ queue: [entry] }, [event]);
      service.showEvent(entry.occurrenceId);
      terraformingService.getEuropaImpactCommitmentBlockers.mockReturnValue(['Insufficient resources']);
      service.applyChoice(event.choices[0], currentAction(service));
      expect(terraformingService.commitVenusOpeningDecision).not.toHaveBeenCalled();
      expect(service.currentEvent()?.id).toBe(event.id);
      expect(gameState.cultureEventQueue()).toContainEqual(entry);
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
    it('allows a no-choice notice to close during a phase-choice pause', () => {
      const event = makeCultureEvent({ id: 'ce_venus_evt_cloud_settlement_buoyancy', priority: true });
      const entry = makeCultureEventEntry({ eventId: event.id, priority: true });
      const { service, gameState } = setup({ queue: [entry] }, [event], {
        commandBoundarySynchronizes: false,
        phaseChoicePaused: true,
      });

      service.showEvent(entry.occurrenceId);
      service.closeCurrentEvent(currentAction(service));

      expect(gameState.completeCultureEvent).toHaveBeenCalledWith(entry.occurrenceId);
      expect(service.isDisplayingEvent()).toBe(false);
    });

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
