import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { TerraformingService } from './terraforming.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { MercuryBuildService } from './mercury-build.service';
import { LogisticsService } from './logistics.service';
import { createInitialJovianExportNetworks } from '@app/core/models';
import type { EuropaState, PlacedBuilding, PlanetState, PlanetVisualParams, PlanetTerraformingState, PendingPhaseEvent } from '@app/core/models';

export function makeVisualParams(overrides: Partial<PlanetVisualParams> = {}): PlanetVisualParams {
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

export function makePlanetState(overrides: Partial<PlanetState> = {}): PlanetState {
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

export function makeTerraformingState(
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
    actionDeliveries: [],
    waterLevelKm3: 0,
    ...overrides,
  };
}

/** Minimal phase fixture matching TerraformingPhase interface */
export function makePhase(id: string, order: number) {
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
    conditionEffectFields: ['temperatureCelsius', 'pressureAtm'],
  };
}

// ---------------------------------------------------------------------------
// Mock factories
// ---------------------------------------------------------------------------

export function makeGameStateMock(opts: {
  gameYear?: number;
  terraforming?: Record<string, PlanetTerraformingState>;
  planets?: Record<string, PlanetState>;
  unlockedPlanets?: string[];
  europaState?: EuropaState;
  rareMetals?: number;
  mercuryBuildings?: PlacedBuilding[];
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
  const mercuryBuildingsSig = signal<PlacedBuilding[]>(opts.mercuryBuildings ?? [{
    id: 'test-mass-driver', buildingId: 'mass_driver', col: 0, row: 0, status: 'operational',
    buildProgressYears: 1, totalBuildYears: 1, commissionedYear: 2033,
  }]);
  const europaImpactMissionSig = signal({
    moonId: 'europa' as const,
    status: 'native' as const,
    destinationPlanetId: null,
    departureYear: null,
    arrivalYear: null,
  });
  const jovianExportNetworksSig = signal(createInitialJovianExportNetworks());

  const unlockedSet = new Set(opts.unlockedPlanets ?? ['mars']);
  const unlocksSig = signal(Object.fromEntries(
    ['earth', 'mercury', 'mars', 'venus'].map((id) => [
      id,
      { status: unlockedSet.has(id) ? 'unlocked' as const : 'locked' as const },
    ]),
  ));

  return {
    // Readable signals
    gameYear: yearSig.asReadonly(),
    terraforming: tfSig.asReadonly(),
    planets: planetsSig.asReadonly(),
    europaState: europaSig.asReadonly(),
    dysonCoveragePercent: dysonSig.asReadonly(),
    mercuryResources: resourcesSig.asReadonly(),
    mercuryAvailableResources: resourcesSig.asReadonly(),
    mercuryBuildings: mercuryBuildingsSig.asReadonly(),
    planetUnlocks: unlocksSig.asReadonly(),
    europaImpactMission: europaImpactMissionSig.asReadonly(),
    jovianExportNetworks: jovianExportNetworksSig.asReadonly(),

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
      (id: string, phaseId: string, startYear: number, duration: number,
        phaseStartConditions?: PlanetTerraformingState['phaseStartConditions']) => {
        tfSig.update((tf) => {
          const p = tf[id];
          if (!p) return tf;
          return { ...tf, [id]: {
            ...p,
            currentPhaseId: phaseId,
            phaseStartYear: startYear,
            effectivePhaseDuration: duration,
            phaseStartConditions,
          } };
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
    queueTerraformingActionDelivery: vi.fn(),
    removeTerraformingActionDelivery: vi.fn(),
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
    updatePlanetEnvironment: vi.fn((id: string, patch: Partial<PlanetState>) => {
      planetsSig.update((planets) => {
        const planet = planets[id];
        return planet ? { ...planets, [id]: { ...planet, ...patch } } : planets;
      });
    }),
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
    completeDueEuropaImpactMission: vi.fn(),
    startEuropaImpactMission: vi.fn(),
    activateJovianExportNetwork: vi.fn(),
    progressJovianExportNetwork: vi.fn(),
    applyJovianExportDelivery: vi.fn(),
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
    updateMercuryResources: vi.fn((delta: { commonOre?: number; rareMetals?: number; polarVolatiles?: number }) => {
      resourcesSig.update((r) => ({
        commonOre: r.commonOre + (delta.commonOre ?? 0),
        rareMetals: r.rareMetals + (delta.rareMetals ?? 0),
        polarVolatiles: r.polarVolatiles + (delta.polarVolatiles ?? 0),
      }));
    }),
  };
}

export function makeDataMock() {
  const phase1 = makePhase('mars_phase_1_warming', 0);
  const phase2 = makePhase('mars_phase_2_nitrogen', 1);
  phase2.prerequisitePhaseIds = ['mars_phase_1_warming'];
  const venusCooling = {
    ...makePhase('venus_phase_1_cooling', 1),
    planetId: 'venus',
  };
  const venusOpeningDecision = {
    ...makePhase('venus_opening_decision', 0),
    planetId: 'venus',
    conditionEffectFields: [],
    choices: [{
      ...makePhase('venus_opening_decision', 0).choices[0],
      id: 'venus_od_europa_impact',
      europaImpactConfig: {
        redirectionYears: 60,
        solarDayEarthDays: { min: 2, max: 8 },
        temperatureIncreaseCelsius: 60,
        atmospherePressureDeltaAtm: 5,
        waterCoveragePercent: 40,
      },
    }],
  };

  return {
    getMercuryComponent: vi.fn((id: string) => id.startsWith('europa_') ? {
      id,
      cost: { commonOre: 20, rareMetals: 30, polarVolatiles: 3 },
    } : undefined),
    getPlanet: vi.fn((id: string) => ({
      initialState: { atmosphereColor: id === 'venus' ? '#ffcc44' : '#cc6644' },
    })),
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
          openingDecision: venusOpeningDecision,
          phases: [venusCooling],
          alwaysAvailable: [],
          sliders: [],
        };
      }
      throw new Error(`Unknown planet: ${id}`);
    }),
    getCultureEvent: vi.fn((id: string) => {
      if (id === 'ce_venus_europa_impact') {
        return { id };
      }
      return undefined;
    }),
  };
}

export function makeEventBusMock() {
  return {
    terraformingPhaseChanged$: new Subject<{ planetId: string; phase: number }>(),
    terraformingPhaseCompleted$: new Subject<{ planetId: string; phase: number }>(),
    terraformingChoiceApplied$: new Subject<{ planetId: string; choiceId: string }>(),
    cultureEventRequested$: new Subject<{ eventId: string; priority?: boolean }>(),
  };
}

// ---------------------------------------------------------------------------
// Test setup helper
// ---------------------------------------------------------------------------

export function setup(
  gameState: ReturnType<typeof makeGameStateMock>,
  data: Partial<ReturnType<typeof makeDataMock>> = makeDataMock(),
  eventBus: ReturnType<typeof makeEventBusMock> = makeEventBusMock(),
): TerraformingService {
  const dataMock = { ...makeDataMock(), ...data };
  TestBed.configureTestingModule({
    providers: [
      TerraformingService,
      { provide: DataService, useValue: dataMock },
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: eventBus },
      {
        provide: MercuryBuildService,
        useValue: { queueComponent: vi.fn(() => true), countQueuedAndBuilt: vi.fn(() => 0) },
      },
      { provide: LogisticsService, useValue: { isOperational: vi.fn(() => false) } },
      {
        provide: DebugService,
        useValue: {
          crashEuropa: signal(false).asReadonly(),
          enableTerraforming: signal(false).asReadonly(),
          mercuryBaseAvailable: signal(false).asReadonly(),
        },
      },
    ],
  });
  return TestBed.inject(TerraformingService);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

