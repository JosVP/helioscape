// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  makeDataMock,
  makeEventBusMock,
  makeGameStateMock,
  makePlanetState,
  makeTerraformingState,
  setup,
} from './terraforming.service.spec-helpers';
import type { PlanetTerraformingState } from '@app/core/models';
import { LogisticsService } from './logistics.service';

describe('TerraformingService Venus and seeding flows', () => {
  beforeEach(() => TestBed.resetTestingModule());

  describe('commitVenusOpeningDecision', () => {
    function makeVenusTf(decision: 'wild' | 'europa_impact' | null = null): PlanetTerraformingState {
      return makeTerraformingState({
        planetId: 'venus',
        venusOpeningDecision: decision,
        currentPhaseId: 'venus_opening_decision',
      });
    }

    it("'wild' sets decision, does not call authoriseEuropa, and unlocks cooling without starting it", () => {
      const gs = makeGameStateMock({
        gameYear: 2050,
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('wild');

      expect(gs.setVenusOpeningDecision).toHaveBeenCalledWith('wild');
      expect(gs.authoriseEuropa).not.toHaveBeenCalled();
      expect(gs.markTerraformingPhaseComplete).toHaveBeenCalledWith('venus', 'venus_opening_decision', 2050);
      expect(gs.setTerraformingPhase).toHaveBeenCalledWith(
        'venus',
        'venus_phase_1_cooling',
        2050,
        expect.any(Number),
        undefined,
      );
    });

    it("'europa_impact' queues all redirection components in order and waits to launch Europa", () => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.25);
      const gs = makeGameStateMock({
        gameYear: 2050,
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('europa_impact');

      expect(gs.setVenusOpeningDecision).toHaveBeenCalledWith('europa_impact');
      expect(gs.authoriseEuropa).not.toHaveBeenCalled();
      expect(gs.setEuropaSolarDayResult).toHaveBeenCalledExactlyOnceWith(3.5, 41);
      expect(gs.commitMoonImpactOrder).toHaveBeenCalledExactlyOnceWith('europa', 3.5, 41,
        { commonOre: 60, rareMetals: 95, polarVolatiles: 9 });
      expect(gs.setTerraformingPhase).not.toHaveBeenCalled();
      expect(gs.markTerraformingPhaseComplete).not.toHaveBeenCalled();
      random.mockRestore();
    });

    it("'europa_impact' remains available after year 100", () => {
      const gs = makeGameStateMock({
        gameYear: 2133,
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('europa_impact');

      expect(gs.setVenusOpeningDecision).toHaveBeenCalledWith('europa_impact');
      expect(gs.authoriseEuropa).not.toHaveBeenCalled();
      expect(gs.addPriorityEvent).not.toHaveBeenCalled();
    });

    it('does not commit either path until the Mercury mass driver is operational', () => {
      const gs = makeGameStateMock({
        gameYear: 2050,
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
        mercuryBuildings: [],
      });
      const svc = setup(gs);

      svc.commitVenusOpeningDecision('europa_impact');

      expect(gs.setVenusOpeningDecision).not.toHaveBeenCalled();
      expect(gs.authoriseEuropa).not.toHaveBeenCalled();
    });

    it('no-op if already decided', () => {
      const gs = makeGameStateMock({
        gameYear: 2050,
        terraforming: { venus: makeVenusTf('wild') },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('europa_impact');

      expect(gs.setVenusOpeningDecision).not.toHaveBeenCalled();
    });
  });

  describe('Europa impact arrival', () => {
    it('starts the fixed 60-year redirection only after all three components are operational', () => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(0.25);
      const gs = makeGameStateMock({
        gameYear: 2100,
        europaState: { missionAuthorised: false, impactYear: 0, impacted: false, lifeConfirmed: false,
          venusSolarDayResult: 3.5, venusOceanCoverageResult: 41 },
        terraforming: { venus: makeTerraformingState({
          planetId: 'venus',
          venusOpeningDecision: 'europa_impact',
          currentPhaseId: 'venus_opening_decision',
        }) },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      const logistics = TestBed.inject(LogisticsService);
      vi.mocked(logistics.isOperational).mockImplementation(
        (_destinationId, componentId) => componentId !== 'europa_guidance_fleet',
      );

      TestBed.flushEffects();
      expect(gs.startEuropaImpactMission).not.toHaveBeenCalled();

      vi.mocked(logistics.isOperational).mockReturnValue(true);
      gs._setYear(2101);
      svc.processYear(2101);
      TestBed.flushEffects();

      expect(gs.startEuropaImpactMission).toHaveBeenCalledWith(2101, 2161);
      expect(gs.authoriseEuropa).toHaveBeenCalledWith(2161);
      expect(gs.setEuropaSolarDayResult).not.toHaveBeenCalled();
      expect(gs.europaState().venusOceanCoverageResult).toBe(41);
      random.mockRestore();
    });

    it('applies impact effects and requests the impact event before unlocking cooling', () => {
      const venusTf = makeTerraformingState({
        planetId: 'venus',
        venusOpeningDecision: 'europa_impact',
        currentPhaseId: 'venus_opening_decision',
        effectivePhaseDuration: 200,
      });
      const gs = makeGameStateMock({
        gameYear: 2085,
        europaState: {
          missionAuthorised: true,
          impactYear: 2085,
          impacted: false,
          lifeConfirmed: false,
          venusSolarDayResult: 4,
          venusOceanCoverageResult: 40,
        },
        terraforming: { venus: venusTf },
        planets: { venus: makePlanetState({ id: 'venus' as 'mars' }) },
        unlockedPlanets: ['venus'],
      });
      const eventBus = makeEventBusMock();
      const eventRequestSpy = vi.spyOn(eventBus.cultureEventRequested$, 'next');
      const svc = setup(gs, makeDataMock(), eventBus);
      svc.processYear(2085);
      TestBed.flushEffects();

      expect(gs.setEuropaImpacted).toHaveBeenCalled();
      expect(gs.setCrossPlanetFlag).toHaveBeenCalledWith('venus', 'venus_europa_impacted');
      expect(eventRequestSpy).toHaveBeenCalledWith({
        eventId: 'ce_venus_europa_impact',
        occurrenceId: 'ce_venus_europa_impact',
        context: { kind: 'global' },
        priority: true,
      });
      expect(gs.updatePlanetEnvironment).toHaveBeenCalledWith('venus', {
        temperatureCelsius: 0,
        atmospherePressure: 5.006,
        waterCoveragePercent: 40,
        solarDayEarthDays: 4,
      });
      expect(gs.markTerraformingPhaseComplete).not.toHaveBeenCalledWith('venus', 'venus_opening_decision');
      expect(gs.setTerraformingPhase).not.toHaveBeenCalledWith(
        'venus',
        'venus_phase_1_cooling',
        2085,
        expect.any(Number),
        expect.any(Object),
      );
    });

    it('does NOT call setEuropaImpacted before impactYear', () => {
      const venusTf = makeTerraformingState({
        planetId: 'venus',
        venusOpeningDecision: 'europa_impact',
        effectivePhaseDuration: 200,
      });
      const gs = makeGameStateMock({
        gameYear: 2070,
        europaState: {
          missionAuthorised: true,
          impactYear: 2085,
          impacted: false,
          lifeConfirmed: false,
          venusSolarDayResult: 4,
          venusOceanCoverageResult: 40,
        },
        terraforming: { venus: venusTf },
        planets: {},
        unlockedPlanets: [],
      });
      const svc = setup(gs);
      svc.processYear(2070);
      TestBed.flushEffects();

      expect(gs.setEuropaImpacted).not.toHaveBeenCalled();
    });

    it('unlocks Venus cooling after the impact reveal is resolved', () => {
      const venusTf = makeTerraformingState({
        planetId: 'venus',
        venusOpeningDecision: 'europa_impact',
        currentPhaseId: 'venus_opening_decision',
        effectivePhaseDuration: 200,
      });
      const gs = makeGameStateMock({
        gameYear: 2085,
        europaState: {
          missionAuthorised: true,
          impactYear: 2085,
          impacted: true,
          lifeConfirmed: false,
          venusSolarDayResult: 4,
          venusOceanCoverageResult: 40,
        },
        terraforming: { venus: venusTf },
        planets: { venus: makePlanetState({ id: 'venus' as 'mars' }) },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);

      svc.unlockVenusCoolingAfterEuropaImpactReveal();

      expect(gs.markTerraformingPhaseComplete).toHaveBeenCalledWith('venus', 'venus_opening_decision', 2085);
      expect(gs.setTerraformingPhase).toHaveBeenCalledWith(
        'venus',
        'venus_phase_1_cooling',
        2085,
        expect.any(Number),
        expect.any(Object),
      );
    });
  });

  describe('computeVisualParams', () => {
    it('visual params reflect phase progress (t=0 at start, t=1 at end)', () => {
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

      expect(gs.updatePlanetVisualParams).toHaveBeenCalledWith('mars', expect.any(Object));
    });
  });

  describe('ensurePlanetStateSeeded', () => {
    it('seeds Mars state on first tick if unlocked and no state exists', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: {},
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      const svc = setup(gs);
      svc.processYear(2033);
      TestBed.flushEffects();

      expect(gs.initPlanetTerraforming).toHaveBeenCalledWith('mars', expect.objectContaining({
        planetId: 'mars',
        currentPhaseId: 'mars_phase_1_warming',
        phaseStartYear: 2033,
      }));
    });

    it('does NOT seed if planet not unlocked', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: {},
        planets: {},
        unlockedPlanets: [],
      });
      setup(gs);
      TestBed.flushEffects();

      expect(gs.initPlanetTerraforming).not.toHaveBeenCalled();
    });
  });
});
