// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TerraformingService } from './terraforming.service';
import {
  makeDataMock,
  makeEventBusMock,
  makeGameStateMock,
  makePhase,
  makePlanetState,
  makeTerraformingState,
  setup,
} from './terraforming.service.spec-helpers';
import type { PendingPhaseEvent } from '@app/core/models';

describe('TerraformingService', () => {
  beforeEach(() => TestBed.resetTestingModule());

  // -------------------------------------------------------------------------
  // getPhaseProgress
  // -------------------------------------------------------------------------

  describe('getPhaseProgress', () => {
    it('returns 0 at phaseStartYear', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 90 }) },
      });
      const svc = setup(gs);
      expect(svc.getPhaseProgress('mars', 2033)).toBe(0);
    });

    it('returns 1 at phaseStartYear + duration', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 90 }) },
      });
      const svc = setup(gs);
      expect(svc.getPhaseProgress('mars', 2123)).toBe(1);
    });

    it('clamps at 1 when year is far past duration', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 90 }) },
      });
      const svc = setup(gs);
      expect(svc.getPhaseProgress('mars', 9999)).toBe(1);
    });

    it('returns 0 for unknown planet', () => {
      const gs = makeGameStateMock({ gameYear: 2033, terraforming: {} });
      const svc = setup(gs);
      expect(svc.getPhaseProgress('unknown', 2050)).toBe(0);
    });

    it('returns partial progress mid-phase', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 100 }) },
      });
      const svc = setup(gs);
      expect(svc.getPhaseProgress('mars', 2083)).toBeCloseTo(0.5);
    });

    it('returns 0 for a choice-gated phase until a phase choice is active', () => {
      const marsPhase = {
        ...makePhase('mars_phase_1_warming', 0),
        requiresChoice: true,
      };
      const data = {
        getTerraformingPlanet: vi.fn(() => ({
          planetId: 'mars',
          openingDecision: null,
          phases: [marsPhase],
          alwaysAvailable: [],
          sliders: [],
        })),
        getCultureEvent: vi.fn((_id: string) => undefined),
      };
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: {
          mars: makeTerraformingState({
            phaseStartYear: 2033,
            effectivePhaseDuration: 100,
            activeChoiceIds: [],
          }),
        },
      });
      const svc = setup(gs, data);

      expect(svc.getPhaseProgress('mars', 2083)).toBe(0);

      gs._setTerraforming({
        mars: makeTerraformingState({
          phaseStartYear: 2033,
          effectivePhaseDuration: 100,
          activeChoiceIds: ['mars_phase_1_warming_choice_a'],
        }),
      });

      expect(svc.getPhaseProgress('mars', 2083)).toBeCloseTo(0.5);
    });
  });

  // -------------------------------------------------------------------------
  // getConditions
  // -------------------------------------------------------------------------

  describe('getConditions', () => {
    it('interpolates first-phase conditions from the planet baseline once active', () => {
      const marsPhase = {
        ...makePhase('mars_phase_1_warming', 0),
        requiresChoice: true,
      };
      const data = {
        getTerraformingPlanet: vi.fn(() => ({
          planetId: 'mars',
          openingDecision: null,
          phases: [marsPhase],
          alwaysAvailable: [],
          sliders: [],
        })),
        getCultureEvent: vi.fn((_id: string) => undefined),
      };
      const gs = makeGameStateMock({
        gameYear: 2083,
        terraforming: {
          mars: makeTerraformingState({
            phaseStartYear: 2033,
            effectivePhaseDuration: 100,
            activeChoiceIds: ['mars_phase_1_warming_choice_a'],
          }),
        },
        planets: {
          mars: makePlanetState({ atmospherePressure: 0.006, temperatureCelsius: -60 }),
        },
      });
      const svc = setup(gs, data);
      svc.processYear(2083);
      TestBed.flushEffects();

      const conditions = svc.getConditions('mars', 2083);

      expect(conditions?.temperatureCelsius).toBeCloseTo(-50);
      expect(conditions?.pressureAtm).toBeCloseTo(0.053);
    });
  });

  // -------------------------------------------------------------------------
  // Phase advance (via processYear effect)
  // -------------------------------------------------------------------------

  describe('phase advance', () => {
    it('advances phase when progress >= 1', () => {
      const tf = makeTerraformingState({
        phaseStartYear: 2033,
        effectivePhaseDuration: 90,
        completedPhaseIds: [],
        completedPhaseYears: {},
      });
      const gs = makeGameStateMock({
        gameYear: 2150, // 2150 - 2033 = 117 > 90 → progress > 1
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs);
      svc.processYear(2150);
      TestBed.flushEffects();

      expect(gs.markTerraformingPhaseComplete).toHaveBeenCalledWith('mars', 'mars_phase_1_warming', 2150);
      expect(gs.terraforming()['mars']?.completedPhaseYears['mars_phase_1_warming']).toBe(2150);
      expect(gs.advanceTerraformingPhase).toHaveBeenCalledWith('mars');
      expect(gs.setTerraformingPhase).toHaveBeenCalled();
    });

    it('new phase starts at current year', () => {
      const tf = makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 60 });
      const gs = makeGameStateMock({
        gameYear: 2150,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs);
      svc.processYear(2150);
      TestBed.flushEffects();

      const call = gs.setTerraformingPhase.mock.calls[0];
      expect(call[2]).toBe(2150); // startYear = current year
    });

    it('does NOT advance when planet not unlocked', () => {
      const tf = makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 60 });
      const gs = makeGameStateMock({
        gameYear: 2100,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: [], // mars not unlocked
      });
      const svc = setup(gs);
      svc.processYear(2150);
      TestBed.flushEffects();

      expect(gs.advanceTerraformingPhase).not.toHaveBeenCalled();
    });

    it('does NOT advance a choice-gated phase before a phase choice is active', () => {
      const marsPhase = {
        ...makePhase('mars_phase_1_warming', 0),
        requiresChoice: true,
      };
      const data = {
        getTerraformingPlanet: vi.fn(() => ({
          planetId: 'mars',
          openingDecision: null,
          phases: [marsPhase],
          alwaysAvailable: [],
          sliders: [],
        })),
        getCultureEvent: vi.fn((_id: string) => undefined),
      };
      const tf = makeTerraformingState({
        phaseStartYear: 2033,
        effectivePhaseDuration: 60,
        activeChoiceIds: [],
      });
      const gs = makeGameStateMock({
        gameYear: 2150,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs, data);
      svc.processYear(2150);
      TestBed.flushEffects();

      expect(gs.markTerraformingPhaseComplete).not.toHaveBeenCalled();
      expect(gs.setTerraformingPhase).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // applyChoice
  // -------------------------------------------------------------------------

  describe('applyChoice', () => {
    it('deducts Mercury resource cost', () => {
      const tf = makeTerraformingState();
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        rareMetals: 50,
      });
      const svc = setup(gs);
      svc.applyChoice('mars', 'mars_phase_1_warming', 'mars_phase_1_warming_choice_a');

      expect(gs.payMercuryPayment).toHaveBeenCalledWith(
        expect.objectContaining({ rareMetals: 5 }),
        { commonOre: 0, rareMetals: 5, polarVolatiles: 0 });
      expect(gs.mercuryResources().rareMetals).toBe(45);
    });

    it('does not apply if already active', () => {
      const tf = makeTerraformingState({
        activeChoiceIds: ['mars_phase_1_warming_choice_a'],
      });
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
      });
      const svc = setup(gs);
      svc.applyChoice('mars', 'mars_phase_1_warming', 'mars_phase_1_warming_choice_a');

      expect(gs.addTerraformingChoiceNew).not.toHaveBeenCalled();
    });

    it('locks out irreversible choice', () => {
      const tf = makeTerraformingState();
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
      });
      const svc = setup(gs);
      svc.applyChoice('mars', 'mars_phase_1_warming', 'mars_phase_1_warming_choice_b');

      expect(gs.lockOutTerraformingChoices).toHaveBeenCalledWith('mars', [
        'mars_phase_1_warming_choice_b',
      ]);
    });

    it('sets cross-planet flag when setsFlag is present', () => {
      const tf = makeTerraformingState();
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
      });
      const svc = setup(gs);
      svc.applyChoice('mars', 'mars_phase_1_warming', 'mars_phase_1_warming_choice_b');

      expect(gs.setCrossPlanetFlag).toHaveBeenCalledWith('mars', 'mars_phase_1_warming_flag_b');
    });

    it('recalculates effective duration after choice', () => {
      const tf = makeTerraformingState();
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
      });
      const svc = setup(gs);
      svc.applyChoice('mars', 'mars_phase_1_warming', 'mars_phase_1_warming_choice_a');

      expect(gs.updateTerraformingEffectiveDuration).toHaveBeenCalled();
      // base = 90; durationModifier = 0.85 → 76.5
      const call = gs.updateTerraformingEffectiveDuration.mock.calls[0];
      expect(call[1]).toBeCloseTo(76.5);
    });

    it('does not apply if cannot afford cost', () => {
      const tf = makeTerraformingState();
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        rareMetals: 0, // insufficient
      });
      const svc = setup(gs);
      svc.applyChoice('mars', 'mars_phase_1_warming', 'mars_phase_1_warming_choice_a');

      expect(gs.addTerraformingChoiceNew).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // Phase events
  // -------------------------------------------------------------------------

  describe('phase event rolling', () => {
    it('does NOT roll an event before triggerWindowFraction (progress = 0)', () => {
      // phaseStartYear = gameYear → progress = 0, window = 0.65
      const tf = makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 100 });
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs);
      svc.processYear(2033);
      TestBed.flushEffects();

      expect(gs.setPendingPhaseEvent).not.toHaveBeenCalled();
    });

    it('rolls an event when progress is at or past the trigger window', () => {
      // progress = 0.67 (year 2100), triggerWindowFraction = 0.65 → should fire
      const tf = makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 100 });
      const gs = makeGameStateMock({
        gameYear: 2100, // progress = 0.67 ≥ 0.65
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs);
      svc.processYear(2100);
      TestBed.flushEffects();

      // setPendingPhaseEvent should have been called (probability = 1.0 in fixture)
      expect(gs.setPendingPhaseEvent).toHaveBeenCalledWith('mars', expect.objectContaining({
        eventId: 'mars_phase_1_warming_event_1',
      }));
    });

    it('applies ignored outcome when deadline passes', () => {
      const pending: PendingPhaseEvent = {
        eventId: 'mars_phase_1_warming_event_1',
        phaseId: 'mars_phase_1_warming',
        firedYear: 2050,
        deadlineYear: 2058,
        resolvedResponseId: null,
      };
      const tf = makeTerraformingState({
        phaseStartYear: 2033,
        effectivePhaseDuration: 200,
        pendingPhaseEvent: pending,
        firedPhaseEventIds: ['mars_phase_1_warming_event_1'],
      });
      const gs = makeGameStateMock({
        gameYear: 2059, // past deadline
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs);
      svc.processYear(2059);
      TestBed.flushEffects();

      // ignoredEffect.extensionPercent = 40 → 90 * 1.4 = 126
      expect(gs.updateTerraformingEffectiveDuration).toHaveBeenCalledWith(
        'mars',
        expect.any(Number),
      );
      const call = gs.updateTerraformingEffectiveDuration.mock.calls[0];
      expect(call[1]).toBeCloseTo(200 * 1.4);

      expect(gs.setPendingPhaseEvent).toHaveBeenCalledWith('mars', null);
    });
  });

  // -------------------------------------------------------------------------
  // resolvePhaseEvent
  // -------------------------------------------------------------------------

  describe('resolvePhaseEvent', () => {
    function setupWithPendingEvent(
      year: number,
      firedYear: number,
    ): { svc: TerraformingService; gs: ReturnType<typeof makeGameStateMock> } {
      const pending: PendingPhaseEvent = {
        eventId: 'mars_phase_1_warming_event_1',
        phaseId: 'mars_phase_1_warming',
        firedYear,
        deadlineYear: firedYear + 8,
        resolvedResponseId: null,
      };
      const tf = makeTerraformingState({
        phaseStartYear: 2033,
        effectivePhaseDuration: 200,
        pendingPhaseEvent: pending,
        firedPhaseEventIds: ['mars_phase_1_warming_event_1'],
      });
      const gs = makeGameStateMock({ gameYear: year, terraforming: { mars: tf }, planets: { mars: makePlanetState() } });
      const svc = setup(gs);
      return { svc, gs };
    }

    it('best tier — no duration change', () => {
      const { svc, gs } = setupWithPendingEvent(2051, 2050);
      svc.resolvePhaseEvent('mars', 'mars_phase_1_warming_event_1_best');

      expect(gs.resolvePhaseEventNew).toHaveBeenCalledWith('mars', 'mars_phase_1_warming_event_1_best');
      expect(gs.updateTerraformingEffectiveDuration).not.toHaveBeenCalled();
    });

    it('partial tier — extends duration by 15%', () => {
      const { svc, gs } = setupWithPendingEvent(2051, 2050);
      svc.resolvePhaseEvent('mars', 'mars_phase_1_warming_event_1_partial');

      expect(gs.updateTerraformingEffectiveDuration).toHaveBeenCalledWith(
        'mars',
        expect.closeTo(200 * 1.15, 0),
      );
    });

    it('partial tier blocked past availableForFirstYears', () => {
      // firedYear=2050, year=2057 → elapsed=7, availableForFirstYears=5 → blocked
      const { svc, gs } = setupWithPendingEvent(2057, 2050);
      svc.resolvePhaseEvent('mars', 'mars_phase_1_warming_event_1_partial');

      expect(gs.resolvePhaseEventNew).not.toHaveBeenCalled();
    });
  });

});
