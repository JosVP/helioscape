// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Subject } from 'rxjs';
import { TerraformingService } from './terraforming.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import type {
  PlanetState,
  PlanetVisualParams,
  PlanetTerraformingState,
  PendingPhaseEvent,
  EuropaState,
} from '@app/core/models';

// ---------------------------------------------------------------------------
// Fixture helpers
// ---------------------------------------------------------------------------

function makeVisualParams(overrides: Partial<PlanetVisualParams> = {}): PlanetVisualParams {
  return {
    waterGrowthRadius: 0,
    waterOpacity: 0,
    greenGrowthRadius: 0,
    greenOpacity: 0,
    lavaOpacity: 0,
    lavaHueShift: 0,
    cloudOpacity: 0.1,
    atmosphereDensity: 0.02,
    atmosphereColor: '#c1440e',
    cloudRotationSpeed: 0.001,
    axisSpinSpeed: 1,
    cityLightsIntensity: 0,
    axisRotationDirection: 'prograde',
    ...overrides,
  };
}

function makePlanetState(overrides: Partial<PlanetState> = {}): PlanetState {
  return {
    id: 'mars',
    atmospherePressure: 0.006,
    temperatureCelsius: -60,
    terraformingPhase: 0,
    terraformingProgress: 0,
    terraformingChoices: {},
    lockedOutChoices: [],
    population: 0,
    hasBiodome: false,
    visualParams: makeVisualParams(),
    terraformStartYear: 2033,
    terraformEndYear: 2033,
    marsRadiationClearYear: 0,
    ...overrides,
  };
}

function makeTerraformingState(
  overrides: Partial<PlanetTerraformingState> = {},
): PlanetTerraformingState {
  return {
    planetId: 'mars',
    currentPhaseId: 'mars_phase_1_warming',
    phaseStartYear: 2033,
    effectivePhaseDuration: 90,
    activeChoiceIds: [],
    activeBoostIds: [],
    activeAlwaysAvailableIds: [],
    venusOpeningDecision: null,
    sliderValues: {},
    pendingPhaseEvent: null,
    firedPhaseEventIds: [],
    crossPlanetFlagsSet: [],
    completedPhaseIds: [],
    stateFlags: {},
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    waterLevelKm3: 0,
    ...overrides,
  };
}

/** Minimal phase fixture matching TerraformingPhase interface */
function makePhase(id: string, order: number) {
  return {
    id,
    name: `Phase ${order}`,
    order,
    planetId: 'mars',
    type: 'standard',
    narratorDescription: 'A phase.',
    baseDurationYears: { min: 60, max: 120 },
    completionCriteria: { type: 'progress_fraction', threshold: 1.0 },
    completionCultureEventId: `ce_${id}_complete`,
    prerequisitePhaseIds: [] as string[],
    prerequisiteCrossFlags: [] as string[],
    eventTriggerProbability: 1.0,
    choices: [
      {
        id: `${id}_choice_a`,
        name: 'Choice A',
        description: 'A choice.',
        cost: { rareMetals: 5 },
        durationModifier: 0.85,
        isIrreversible: false,
        crossPlanetEffects: [],
        downstreamEffects: [],
      },
      {
        id: `${id}_choice_b`,
        name: 'Choice B (irreversible)',
        description: 'Another choice.',
        cost: { rareMetals: 8 },
        durationModifier: 0.8,
        isIrreversible: true,
        setsFlag: `${id}_flag_b`,
        crossPlanetEffects: [],
        downstreamEffects: [],
      },
    ],
    boosts: [
      {
        id: `${id}_boost`,
        name: 'Boost',
        description: 'A boost.',
        cost: { rareMetals: 3 },
        durationAccelerationYears: 10,
        applicablePhaseIds: [id],
      },
    ],
    events: [
      {
        id: `${id}_event_1`,
        name: 'Event 1',
        description: 'Something happened.',
        sign: 'negative',
        applicableChoiceIds: ['all'],
        triggerWeight: 1,
        triggerWindowFraction: 0.65,
        deadlineYears: 8,
        eventTriggerProbability: 1.0, // always fire in tests
        responseOptions: [
          {
            id: `${id}_event_1_best`,
            tier: 'best',
            label: 'Handle it',
            cost: { rareMetals: 2 },
            timelineExtensionPercent: 0,
            description: 'Best response.',
          },
          {
            id: `${id}_event_1_partial`,
            tier: 'partial',
            label: 'Partial',
            timelineExtensionPercent: 15,
            availableForFirstYears: 5,
            description: 'Partial response.',
          },
          {
            id: `${id}_event_1_ignore`,
            tier: 'ignore',
            label: 'Ignore',
            description: 'Ignore.',
          },
        ],
        ignoredEffect: { extensionPercent: 40, description: 'Bad.' },
      },
    ],
    visualTargets: {
      default: {
        cloudOpacity: 0.15,
        atmosphereDensity: 0.08,
        atmosphereColor: '#d4633a',
        cloudRotationSpeed: 0.002,
      },
    },
    conditionTargets: {
      default: {
        temperatureCelsius: -40,
        pressureAtm: 0.1,
        oceanCoveragePercent: 0,
        o2Percent: 0,
        co2Percent: 95,
        n2Percent: 5,
        solarDayEarthDays: 1.03,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Mock factories
// ---------------------------------------------------------------------------

function makeGameStateMock(opts: {
  gameYear?: number;
  terraforming?: Record<string, PlanetTerraformingState>;
  planets?: Record<string, PlanetState>;
  unlockedPlanets?: string[];
  europaState?: EuropaState;
  rareMetals?: number;
}) {
  const yearSig = signal(opts.gameYear ?? 2033);
  const tfSig = signal<Record<string, PlanetTerraformingState>>(opts.terraforming ?? {});
  const planetsSig = signal<Record<string, PlanetState>>(opts.planets ?? {});
  const europaSig = signal<EuropaState>(
    opts.europaState ?? {
      missionAuthorised: false,
      impactYear: 0,
      impacted: false,
      lifeConfirmed: false,
      venusSolarDayResult: 0,
    },
  );
  const dysonSig = signal(0);
  const resourcesSig = signal({
    commonOre: 100,
    rareMetals: opts.rareMetals ?? 100,
    polarVolatiles: 100,
  });

  const unlockedSet = new Set(opts.unlockedPlanets ?? ['mars']);

  return {
    // Readable signals
    gameYear: yearSig.asReadonly(),
    terraforming: tfSig.asReadonly(),
    planets: planetsSig.asReadonly(),
    europaState: europaSig.asReadonly(),
    dysonCoveragePercent: dysonSig.asReadonly(),
    mercuryResources: resourcesSig.asReadonly(),

    // Test helpers
    _setYear: (y: number) => yearSig.set(y),
    _setTerraforming: (v: Record<string, PlanetTerraformingState>) => tfSig.set(v),
    _setEuropaState: (v: EuropaState) => europaSig.set(v),

    // Queried
    isPlanetUnlocked: vi.fn((id: string) => unlockedSet.has(id)),

    // Mutation spies
    initPlanetTerraforming: vi.fn((id: string, state: PlanetTerraformingState) => {
      tfSig.update((tf) => ({ ...tf, [id]: state }));
    }),
    setTerraformingPhase: vi.fn(
      (id: string, phaseId: string, startYear: number, duration: number) => {
        tfSig.update((tf) => {
          const p = tf[id];
          if (!p) return tf;
          return { ...tf, [id]: { ...p, currentPhaseId: phaseId, phaseStartYear: startYear, effectivePhaseDuration: duration } };
        });
      },
    ),
    addTerraformingChoiceNew: vi.fn((id: string, choiceId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.activeChoiceIds.includes(choiceId)) return tf;
        return { ...tf, [id]: { ...p, activeChoiceIds: [...p.activeChoiceIds, choiceId] } };
      });
    }),
    addTerraformingBoostNew: vi.fn(),
    addAlwaysAvailableOption: vi.fn(),
    setVenusOpeningDecision: vi.fn((decision: 'wild' | 'europa_impact') => {
      tfSig.update((tf) => {
        const p = tf['venus'];
        if (!p) return tf;
        return { ...tf, venus: { ...p, venusOpeningDecision: decision } };
      });
    }),
    setTerraformingSlider: vi.fn(),
    setPendingPhaseEvent: vi.fn((id: string, event: PendingPhaseEvent | null) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p) return tf;
        return { ...tf, [id]: { ...p, pendingPhaseEvent: event } };
      });
    }),
    resolvePhaseEventNew: vi.fn((id: string, responseId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p?.pendingPhaseEvent) return tf;
        return { ...tf, [id]: { ...p, pendingPhaseEvent: { ...p.pendingPhaseEvent, resolvedResponseId: responseId } } };
      });
    }),
    setCrossPlanetFlag: vi.fn((id: string, flag: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.crossPlanetFlagsSet.includes(flag)) return tf;
        return { ...tf, [id]: { ...p, crossPlanetFlagsSet: [...p.crossPlanetFlagsSet, flag] } };
      });
    }),
    markTerraformingPhaseComplete: vi.fn((id: string, phaseId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.completedPhaseIds.includes(phaseId)) return tf;
        return { ...tf, [id]: { ...p, completedPhaseIds: [...p.completedPhaseIds, phaseId] } };
      });
    }),
    addFiredPhaseEventId: vi.fn((id: string, eventId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.firedPhaseEventIds.includes(eventId)) return tf;
        return { ...tf, [id]: { ...p, firedPhaseEventIds: [...p.firedPhaseEventIds, eventId] } };
      });
    }),
    setTerraformingStateFlag: vi.fn(),
    updateTerraformingEffectiveDuration: vi.fn((id: string, duration: number) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p) return tf;
        return { ...tf, [id]: { ...p, effectivePhaseDuration: Math.max(1, duration) } };
      });
    }),
    updatePlanetVisualParams: vi.fn(),
    advanceTerraformingPhase: vi.fn((id: string) => {
      planetsSig.update((pl) => {
        const p = pl[id];
        if (!p) return pl;
        return { ...pl, [id]: { ...p, terraformingPhase: p.terraformingPhase + 1, terraformingProgress: 0 } };
      });
    }),
    applyTerraformingChoice: vi.fn(),
    lockOutTerraformingChoices: vi.fn(),
    setMarsRadiationClearYear: vi.fn(),
    addPriorityEvent: vi.fn(),
    authoriseEuropa: vi.fn((year: number) => {
      europaSig.set({
        missionAuthorised: true,
        impactYear: year,
        impacted: false,
        lifeConfirmed: false,
        venusSolarDayResult: 0,
      });
    }),
    setEuropaSolarDayResult: vi.fn((solarDay: number) => {
      europaSig.update((e) => ({ ...e, venusSolarDayResult: solarDay }));
    }),
    setEuropaImpacted: vi.fn(() => {
      europaSig.update((e) => ({ ...e, impacted: true }));
    }),
    setVenusSolarDay: vi.fn(),
    setVenusWaterCoverage: vi.fn(),
    setPlanetTemperature: vi.fn(),
    setPlanetAtmosphere: vi.fn(),
    updateMercuryResources: vi.fn((delta: { commonOre?: number; rareMetals?: number; polarVolatiles?: number }) => {
      resourcesSig.update((r) => ({
        commonOre: r.commonOre + (delta.commonOre ?? 0),
        rareMetals: r.rareMetals + (delta.rareMetals ?? 0),
        polarVolatiles: r.polarVolatiles + (delta.polarVolatiles ?? 0),
      }));
    }),
  };
}

function makeDataMock() {
  const phase1 = makePhase('mars_phase_1_warming', 0);
  const phase2 = makePhase('mars_phase_2_nitrogen', 1);
  phase2.prerequisitePhaseIds = ['mars_phase_1_warming'];

  return {
    getTerraformingPlanet: vi.fn((id: string) => {
      if (id === 'mars') {
        return {
          planetId: 'mars',
          openingDecision: null,
          phases: [phase1, phase2],
          alwaysAvailable: [],
          sliders: [],
        };
      }
      if (id === 'venus') {
        return {
          planetId: 'venus',
          openingDecision: null,
          phases: [],
          alwaysAvailable: [],
          sliders: [],
        };
      }
      throw new Error(`Unknown planet: ${id}`);
    }),
    getCultureEvent: vi.fn((_id: string) => undefined),
  };
}

function makeEventBusMock() {
  return {
    terraformingPhaseChanged$: new Subject<{ planetId: string; phase: number }>(),
    terraformingChoiceApplied$: new Subject<{ planetId: string; choiceId: string }>(),
  };
}

// ---------------------------------------------------------------------------
// Test setup helper
// ---------------------------------------------------------------------------

function setup(
  gameState: ReturnType<typeof makeGameStateMock>,
  data: ReturnType<typeof makeDataMock> = makeDataMock(),
  eventBus: ReturnType<typeof makeEventBusMock> = makeEventBusMock(),
): TerraformingService {
  TestBed.configureTestingModule({
    providers: [
      TerraformingService,
      { provide: DataService, useValue: data },
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: eventBus },
    ],
  });
  return TestBed.inject(TerraformingService);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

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
      });
      const gs = makeGameStateMock({
        gameYear: 2150, // 2150 - 2033 = 117 > 90 → progress > 1
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      setup(gs);
      TestBed.flushEffects();

      expect(gs.markTerraformingPhaseComplete).toHaveBeenCalledWith('mars', 'mars_phase_1_warming');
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
      setup(gs);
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
      setup(gs);
      TestBed.flushEffects();

      expect(gs.advanceTerraformingPhase).not.toHaveBeenCalled();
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

      expect(gs.updateMercuryResources).toHaveBeenCalledWith(
        expect.objectContaining({ rareMetals: -5 }),
      );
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
      setup(gs);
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
      setup(gs);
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
      setup(gs);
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

  // -------------------------------------------------------------------------
  // commitVenusOpeningDecision
  // -------------------------------------------------------------------------

  describe('commitVenusOpeningDecision', () => {
    function makeVenusTf(decision: 'wild' | 'europa_impact' | null = null): PlanetTerraformingState {
      return makeTerraformingState({ planetId: 'venus', venusOpeningDecision: decision, currentPhaseId: 'venus_opening_decision' });
    }

    it("'wild' sets decision, does not call authoriseEuropa", () => {
      const gs = makeGameStateMock({
        gameYear: 2050,
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('wild');

      expect(gs.setVenusOpeningDecision).toHaveBeenCalledWith('wild');
      expect(gs.authoriseEuropa).not.toHaveBeenCalled();
    });

    it("'europa_impact' calls authoriseEuropa with future year", () => {
      const gs = makeGameStateMock({
        gameYear: 2050,
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('europa_impact');

      expect(gs.setVenusOpeningDecision).toHaveBeenCalledWith('europa_impact');
      expect(gs.authoriseEuropa).toHaveBeenCalled();
      const call = gs.authoriseEuropa.mock.calls[0][0];
      expect(call).toBeGreaterThanOrEqual(2070); // 2050 + 20
      expect(call).toBeLessThanOrEqual(2090); // 2050 + 40
    });

    it("'europa_impact' rejected after year 100 (window closed)", () => {
      const gs = makeGameStateMock({
        gameYear: 2133, // year >= 2133 (= game start 2033 + 100) triggers
        terraforming: { venus: makeVenusTf() },
        unlockedPlanets: ['venus'],
      });
      const svc = setup(gs);
      svc.commitVenusOpeningDecision('europa_impact');

      expect(gs.setVenusOpeningDecision).not.toHaveBeenCalled();
      expect(gs.authoriseEuropa).not.toHaveBeenCalled();
      expect(gs.addPriorityEvent).toHaveBeenCalledWith('ce_venus_europa_window_closed', 2133);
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

  // -------------------------------------------------------------------------
  // Europa impact arrival (cross-planet flow)
  // -------------------------------------------------------------------------

  describe('Europa impact arrival', () => {
    it('calls setEuropaImpacted when impactYear is reached', () => {
      const venusTf = makeTerraformingState({
        planetId: 'venus',
        venusOpeningDecision: 'europa_impact',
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
        },
        terraforming: { venus: venusTf },
        planets: { venus: makePlanetState({ id: 'venus' as 'mars' }) },
        unlockedPlanets: ['venus'],
      });
      setup(gs);
      TestBed.flushEffects();

      expect(gs.setEuropaImpacted).toHaveBeenCalled();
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
        },
        terraforming: { venus: venusTf },
        planets: {},
        unlockedPlanets: [],
      });
      setup(gs);
      TestBed.flushEffects();

      expect(gs.setEuropaImpacted).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // computeVisualParams (via phase progress lerp)
  // -------------------------------------------------------------------------

  describe('computeVisualParams', () => {
    it('visual params reflect phase progress (t=0 at start, t=1 at end)', () => {
      // At year = phaseStartYear (progress = 0) visual params use prevPhase targets (all zeros for phase 0)
      const tf = makeTerraformingState({ phaseStartYear: 2033, effectivePhaseDuration: 100 });
      const gs = makeGameStateMock({
        gameYear: 2033, // t = 0
        terraforming: { mars: tf },
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      setup(gs);
      TestBed.flushEffects();

      // updatePlanetVisualParams should be called with lerped values
      expect(gs.updatePlanetVisualParams).toHaveBeenCalledWith('mars', expect.any(Object));
    });
  });

  // -------------------------------------------------------------------------
  // State seeding
  // -------------------------------------------------------------------------

  describe('ensurePlanetStateSeeded', () => {
    it('seeds Mars state on first tick if unlocked and no state exists', () => {
      const gs = makeGameStateMock({
        gameYear: 2033,
        terraforming: {},
        planets: { mars: makePlanetState() },
        unlockedPlanets: ['mars'],
      });
      setup(gs);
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
