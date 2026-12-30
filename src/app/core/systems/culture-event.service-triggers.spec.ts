import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCultureEvent, setup } from './culture-event.service.spec-helpers';

describe('CultureEventService event-bus triggers', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it('queues matching event when tech unlocked', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_tech',
      trigger: { type: 'tech_completed', techId: 'earth_fusion_science' } })]);
    eventBus.techUnlocked$.next({ planetId: 'earth', nodeId: 'earth_fusion_science' });
    expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_tech' }));
  });
  it('does not queue events for different tech ID', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_tech',
      trigger: { type: 'tech_completed', techId: 'earth_fusion_science' } })]);
    eventBus.techUnlocked$.next({ planetId: 'earth', nodeId: 'some_other_tech' });
    expect(gameState.addToEventQueue).not.toHaveBeenCalled();
  });
  it('uses recorded completion year for a tech trigger during catch-up', () => {
    const { gameState, eventBus } = setup({ gameYear: 2050 }, [makeCultureEvent({ id: 'ce_tech',
      trigger: { type: 'tech_completed', techId: 'earth_fusion_science' } })]);
    gameState.completedResearchYears = signal({ earth_fusion_science: 2042 }).asReadonly();
    eventBus.techUnlocked$.next({ planetId: 'earth', nodeId: 'earth_fusion_science' });
    expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({
      eventId: 'ce_tech', queuedAtYear: 2042,
    }));
  });
  it('queues matching priority event on milestoneReached', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_type1', priority: true,
      trigger: { type: 'milestone_reached', milestoneId: 'type_1' } })]);
    eventBus.milestoneReached$.next('type_1');
    expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_type1', expect.any(Number), null);
  });
  it('queues matching terraforming choice event', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_shade_mirror', trigger: {
      type: 'terraforming_choice_applied', planet: 'venus', choiceId: 'venus_orbital_shade_mirror',
    } })]);
    eventBus.terraformingChoiceApplied$.next({ planetId: 'venus', choiceId: 'venus_orbital_shade_mirror' });
    expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_shade_mirror' }));
  });
  it('does not queue terraforming event when planet differs', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ trigger: {
      type: 'terraforming_choice_applied', planet: 'venus', choiceId: 'venus_orbital_shade_mirror',
    } })]);
    eventBus.terraformingChoiceApplied$.next({ planetId: 'mars', choiceId: 'venus_orbital_shade_mirror' });
    expect(gameState.addToEventQueue).not.toHaveBeenCalled();
  });
  it('queues Long Shadow two seconds after Venus cooling choice starts', () => {
    vi.useFakeTimers();
    try {
      const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_venus_phase_1', priority: true,
        trigger: { type: 'terraforming_choice_applied', planet: 'venus',
          choiceIds: ['venus_p1_dedicated_mirror', 'venus_p1_dyson_redeploy'] }, triggerDelay: 'queue_interval' })]);
      eventBus.terraformingChoiceApplied$.next({ planetId: 'venus', choiceId: 'venus_p1_dyson_redeploy' });
      expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1999);
      expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_venus_phase_1', priority: true,
        context: { kind: 'planet', planetId: 'venus' } }), null);
    } finally {
      TestBed.resetTestingModule();
      vi.useRealTimers();
    }
  });
  it('queues bio completion for matching planet and phase', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_bio_mars_1',
      trigger: { type: 'bio_phase_complete', planet: 'mars', phase: 'pioneer' } })]);
    eventBus.bioPhaseCompleted$.next({ planetId: 'mars', phaseId: 'pioneer' });
    expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_bio_mars_1' }));
  });
  it('queues bio collapse for matching planet', () => {
    const { gameState, eventBus } = setup({}, [makeCultureEvent({ id: 'ce_bio_collapse',
      trigger: { type: 'bio_phase_collapsed', planet: 'mars' } })]);
    eventBus.bioPhaseCollapsed$.next({ planetId: 'mars', phaseId: 'pioneer' });
    expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_bio_collapse' }));
  });

  // -------------------------------------------------------------------------
  // Venus launch window scripted scheduling
  // -------------------------------------------------------------------------

  describe('Venus launch window scheduling', () => {
    it('does not queue ce_venus_launch_window before the mass driver has run for three years', () => {
      const event = makeCultureEvent({ id: 'ce_venus_launch_window', priority: true });
      const { gameState } = setup(
        {
          gameYear: 2085,
          planetUnlocks: { venus: { status: 'unlocked' } },
          mercuryBuildings: [{ id: 'driver', buildingId: 'mass_driver', col: 0, row: 0,
            paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
            status: 'operational', buildProgressYears: 1, totalBuildYears: 1,
            commissionedYear: 2083 }],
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
              completedPhaseYears: {},
              stateFlags: {},
              dysonShadeInTransit: [],
              asteroidDeliveries: [],
              actionDeliveries: [],
              waterLevelKm3: 0, controlledWater: null,
              venusOpeningDecision: null,
            },
          },
        },
        [event],
      );
      TestBed.flushEffects();
      expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
    });

    it('queues ce_venus_launch_window after the mass driver has run for three years', () => {
      const event = makeCultureEvent({ id: 'ce_venus_launch_window', priority: true });
      const { gameState } = setup(
        {
          gameYear: 2085,
          planetUnlocks: { venus: { status: 'unlocked' } },
          mercuryBuildings: [{ id: 'driver', buildingId: 'mass_driver', col: 0, row: 0,
            paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
            status: 'operational', buildProgressYears: 1, totalBuildYears: 1,
            commissionedYear: 2082 }],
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
              completedPhaseYears: {},
              stateFlags: {},
              dysonShadeInTransit: [],
              asteroidDeliveries: [],
              actionDeliveries: [],
              waterLevelKm3: 0, controlledWater: null,
              venusOpeningDecision: null,
            },
          },
        },
        [event],
      );
      TestBed.flushEffects();
      expect(gameState.addPriorityEvent).toHaveBeenCalledWith('ce_venus_launch_window', 2085, null);
    });
  });
});
