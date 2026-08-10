import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  makeCultureEvent,
  makeCultureEventEntry,
  setup,
} from './culture-event.service.spec-helpers';
import type { CultureEventEntry, EuropaState } from '@app/core/models';

describe('CultureEventService triggers', () => {
  beforeEach(() => TestBed.resetTestingModule());

  describe('_checkTechTriggers', () => {
    it('queues matching event when tech is unlocked', () => {
      const event = makeCultureEvent({
        id: 'ce_tech',
        trigger: { type: 'tech_completed', techId: 'earth_fusion_ignition_theory' },
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.techUnlocked$.next({ planetId: 'earth', nodeId: 'earth_fusion_ignition_theory' });

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_tech' }),
      );
    });

    it('does not queue events for a different tech id', () => {
      const event = makeCultureEvent({
        id: 'ce_tech',
        trigger: { type: 'tech_completed', techId: 'earth_fusion_ignition_theory' },
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.techUnlocked$.next({ planetId: 'earth', nodeId: 'some_other_tech' });

      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });
  });

  describe('_checkMilestoneTriggers', () => {
    it('queues matching event on milestoneReached$', () => {
      const event = makeCultureEvent({
        id: 'ce_type1',
        trigger: { type: 'milestone_reached', milestoneId: 'type_1' },
        priority: true,
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.milestoneReached$.next('type_1');

      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_type1', expect.any(Number));
    });
  });

  describe('_checkTerraformingTriggers', () => {
    it('queues matching event when terraforming choice is applied', () => {
      const event = makeCultureEvent({
        id: 'ce_shade_mirror',
        trigger: {
          type: 'terraforming_choice_applied',
          planet: 'venus',
          choiceId: 'venus_orbital_shade_mirror',
        },
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.terraformingChoiceApplied$.next({
        planetId: 'venus',
        choiceId: 'venus_orbital_shade_mirror',
      });

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_shade_mirror' }),
      );
    });

    it('does not queue when planet does not match', () => {
      const event = makeCultureEvent({
        id: 'ce_shade_mirror',
        trigger: {
          type: 'terraforming_choice_applied',
          planet: 'venus',
          choiceId: 'venus_orbital_shade_mirror',
        },
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.terraformingChoiceApplied$.next({
        planetId: 'mars',
        choiceId: 'venus_orbital_shade_mirror',
      });

      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });

    it('queues the Long Shadow 2 seconds after either Venus cooling choice starts', () => {
      const event = makeCultureEvent({
        id: 'ce_venus_phase_1',
        priority: true,
        trigger: {
          type: 'terraforming_choice_applied',
          planet: 'venus',
          choiceIds: ['venus_p1_dedicated_mirror', 'venus_p1_dyson_redeploy'],
        },
        triggerDelay: 'queue_interval',
      });
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const { gameState, eventBus } = setup({}, [event]);

      eventBus.terraformingChoiceApplied$.next({
        planetId: 'venus',
        choiceId: 'venus_p1_dyson_redeploy',
      });

      expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
      const timer = setTimeoutSpy.mock.calls.find(([, delay]) => delay === 2000);
      expect(timer).toBeTruthy();
      (timer?.[0] as () => void)();
      expect(gameState.addPriorityEvent).toHaveBeenCalledWith(
        'ce_venus_phase_1',
        expect.any(Number),
      );
      setTimeoutSpy.mockRestore();
    });
  });

  describe('_checkBioCompleteTriggers', () => {
    it('queues event when bio phase completes on matching planet + phase', () => {
      const event = makeCultureEvent({
        id: 'ce_bio_mars_1',
        trigger: { type: 'bio_phase_complete', planet: 'mars', phase: 'pioneer' },
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.bioPhaseCompleted$.next({ planetId: 'mars', phaseId: 'pioneer' });

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_bio_mars_1' }),
      );
    });
  });

  describe('_checkBioCollapseTriggers', () => {
    it('queues event when bio phase collapses on matching planet', () => {
      const event = makeCultureEvent({
        id: 'ce_bio_collapse',
        trigger: { type: 'bio_phase_collapsed', planet: 'mars' },
      });
      const { service, gameState, eventBus } = setup({}, [event]);

      eventBus.bioPhaseCollapsed$.next({ planetId: 'mars', phaseId: 'pioneer' });

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_bio_collapse' }),
      );
    });
  });

  // -------------------------------------------------------------------------
  // _checkDysonTriggers
  // -------------------------------------------------------------------------

  describe('_checkDysonTriggers', () => {
    it('queues event when coverage first meets the threshold', () => {
      const event = makeCultureEvent({
        id: 'ce_dyson_10',
        trigger: { type: 'dyson_percent_reached', percent: 10 },
      });
      const { service, gameState } = setup({ dysonCoveragePercent: 0 }, [event]);

      gameState._setDysonCoverage(10);
      TestBed.flushEffects();

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_dyson_10' }),
      );
    });

    it('does not queue when coverage is below threshold', () => {
      const event = makeCultureEvent({
        id: 'ce_dyson_10',
        trigger: { type: 'dyson_percent_reached', percent: 10 },
      });
      const { service, gameState } = setup({ dysonCoveragePercent: 0 }, [event]);

      gameState._setDysonCoverage(9);
      TestBed.flushEffects();

      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // _checkEuropaTrigger
  // -------------------------------------------------------------------------

  describe('_checkEuropaTrigger', () => {
    const authorisedEuropa = (impactYear: number): EuropaState => ({
      missionAuthorised: true,
      impactYear,
      impacted: false,
      lifeConfirmed: false,
      venusSolarDayResult: 0,
    });

    it('does nothing when mission not authorised', () => {
      const { service, gameState } = setup({ gameYear: 2085 }, [
        makeCultureEvent({ id: 'ce_europa_warning' }),
      ]);
      TestBed.flushEffects();
      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });

    it('queues warning exactly when 15 years remain', () => {
      const warningEvent = makeCultureEvent({ id: 'ce_europa_warning' });
      const { service, gameState } = setup(
        {
          gameYear: 2085,
          europaState: authorisedEuropa(2100),
        },
        [warningEvent],
      );

      TestBed.flushEffects(); // year 2085 → 15 years out → queue warning

      expect(gameState.addToEventQueue).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_europa_warning' }),
      );
    });

    it('does not queue warning at 16 years out', () => {
      const warningEvent = makeCultureEvent({ id: 'ce_europa_warning' });
      const { service, gameState } = setup(
        {
          gameYear: 2084,
          europaState: authorisedEuropa(2100),
        },
        [warningEvent],
      );

      TestBed.flushEffects(); // 16 years out

      expect(gameState.addToEventQueue).not.toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_europa_warning' }),
      );
    });

    it('does not queue the Europa impact event directly at impact year', () => {
      const impactEvent = makeCultureEvent({ id: 'ce_europa_impact', priority: true });
      const { gameState } = setup(
        {
          gameYear: 2100,
          europaState: authorisedEuropa(2100),
        },
        [impactEvent],
      );

      TestBed.flushEffects();

      expect(gameState.addPriorityEvent).not.toHaveBeenCalledWith(
        'ce_europa_impact',
        expect.any(Number),
      );
    });

    it('does nothing when already impacted', () => {
      const impactEvent = makeCultureEvent({ id: 'ce_europa_impact', priority: true });
      const { service, gameState } = setup(
        {
          gameYear: 2100,
          europaState: {
            missionAuthorised: true,
            impactYear: 2100,
            impacted: true,
            lifeConfirmed: false,
            venusSolarDayResult: 0,
          },
        },
        [impactEvent],
      );

      TestBed.flushEffects();

      expect(gameState.addToEventQueue).not.toHaveBeenCalled();
      expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // Venus launch window scripted scheduling
  // -------------------------------------------------------------------------

  describe('Venus launch window scheduling', () => {
    it('schedules ce_venus_launch_window once when ce_inner_worlds_unlocked is displayed', () => {
      const event = makeCultureEvent({ id: 'ce_venus_launch_window', priority: true });
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const { eventBus } = setup(
        {
          gameYear: 2085,
          terraforming: {
            venus: {
              planetId: 'venus',
              currentPhaseId: 'venus_opening_decision',
              phaseStartYear: 2085,
              effectivePhaseDuration: 100,
              activeChoiceIds: [],
              activeBoostIds: [],
              activeAlwaysAvailableIds: [],
              sliderValues: {},
              pendingPhaseEvent: null,
              firedPhaseEventIds: [],
              crossPlanetFlagsSet: [],
              completedPhaseIds: [],
              stateFlags: {},
              dysonShadeInTransit: [],
              asteroidDeliveries: [],
              actionDeliveries: [],
              waterLevelKm3: 0,
              venusOpeningDecision: null,
            },
          },
        },
        [event],
      );

      eventBus.cultureEventTriggered$.next('ce_inner_worlds_unlocked');

      const launchWindowTimers = setTimeoutSpy.mock.calls.filter(([, delay]) => delay === 5000);
      expect(launchWindowTimers.length).toBe(1);

      setTimeoutSpy.mockRestore();
    });

    it('queues ce_venus_launch_window when the Inner Worlds follow-up callback executes', () => {
      const event = makeCultureEvent({ id: 'ce_venus_launch_window', priority: true });
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const { gameState, eventBus } = setup(
        {
          gameYear: 2085,
          terraforming: {
            venus: {
              planetId: 'venus',
              currentPhaseId: 'venus_opening_decision',
              phaseStartYear: 2085,
              effectivePhaseDuration: 100,
              activeChoiceIds: [],
              activeBoostIds: [],
              activeAlwaysAvailableIds: [],
              sliderValues: {},
              pendingPhaseEvent: null,
              firedPhaseEventIds: [],
              crossPlanetFlagsSet: [],
              completedPhaseIds: [],
              stateFlags: {},
              dysonShadeInTransit: [],
              asteroidDeliveries: [],
              actionDeliveries: [],
              waterLevelKm3: 0,
              venusOpeningDecision: null,
            },
          },
        },
        [event],
      );

      eventBus.cultureEventTriggered$.next('ce_inner_worlds_unlocked');

      const launchTimerCall = setTimeoutSpy.mock.calls.find(([, delay]) => delay === 5000);
      expect(launchTimerCall).toBeTruthy();
      const callback = launchTimerCall?.[0] as () => void;
      callback();

      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_venus_launch_window', 2085);

      setTimeoutSpy.mockRestore();
    });
  });

  // -------------------------------------------------------------------------
  // _displayEvent — missing definition guard
  // -------------------------------------------------------------------------

});
