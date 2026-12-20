import type { PlanetState, PlanetVisualParams, PlanetTerraformingState } from '@app/core/models';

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
    completedPhaseYears: {},
    stateFlags: {},
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null,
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