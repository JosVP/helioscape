import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type {
  PlanetData,
  PlanetState,
  PlanetTerraformingState,
  TerraformingPhase,
  TerraformingPlanetData,
  VisualTargetSet,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { lerpColor } from '@app/shared/utils/math.utils';
import { beforeEach, describe, expect, it } from 'vitest';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingVisualService } from './terraforming-visual.service';

const OPENING_VISUALS: VisualTargetSet = {
  cloudOpacity: 1,
  atmosphereColor: '#c9a227',
  cloudRotationSpeed: 0.008,
};
const COOLING_VISUALS: VisualTargetSet = {
  cloudOpacity: 0.9,
  atmosphereColor: '#9edcff',
  cloudRotationSpeed: 0.006,
};
const OPENING = makePhase('venus_opening_decision', 0, OPENING_VISUALS);
const COOLING: TerraformingPhase = {
  ...makePhase('venus_phase_1_cooling', 1, COOLING_VISUALS),
  requiresChoice: true,
  choices: [{
    id: 'venus_p1_dedicated_mirror',
    name: 'Dedicated mirror',
    description: 'Test choice.',
    cost: {},
    durationModifier: 1,
    isIrreversible: false,
  }],
};
const CARBONATE_CHOICE_ID = 'venus_p2_carbonate_seeding';
const CO2_REMOVAL: TerraformingPhase = {
  ...makePhase('venus_phase_2_co2_removal', 2, {
    cloudOpacity: 0.6,
    atmosphereColor: '#8c7a4e',
  }),
  requiresChoice: true,
  choices: [{
    id: CARBONATE_CHOICE_ID,
    name: 'Carbonate Catalyst Seeding',
    description: 'Test choice.',
    cost: {},
    durationModifier: 1,
    isIrreversible: false,
  }],
};
const PLANET_DATA: TerraformingPlanetData = {
  planetId: 'venus',
  openingDecision: OPENING,
  phases: [COOLING, CO2_REMOVAL],
  alwaysAvailable: [],
  sliders: [],
};
const TERRAFORMING_STATE: PlanetTerraformingState = {
  planetId: 'venus',
  currentPhaseId: COOLING.id,
  phaseStartYear: 2100,
  effectivePhaseDuration: 100,
  activeChoiceIds: ['venus_p1_dedicated_mirror'],
  activeBoostIds: [],
  activeAlwaysAvailableIds: [],
  venusOpeningDecision: 'wild',
  sliderValues: {},
  pendingPhaseEvent: null,
  firedPhaseEventIds: [],
  crossPlanetFlagsSet: [],
  completedPhaseIds: [OPENING.id],
  completedPhaseYears: { [OPENING.id]: 2033 },
  stateFlags: {},
  dysonShadeInTransit: [],
  asteroidDeliveries: [],
  actionDeliveries: [],
  waterLevelKm3: 0, controlledWater: null,
};
const VENUS = {
  id: 'venus',
  atmospherePressure: 92,
  temperatureCelsius: 465,
  waterCoveragePercent: 0,
  vegetationCoveragePercent: 0,
  solarDayEarthDays: 117,
} as PlanetState;
const VENUS_DATA = {
  initialState: {
    atmosphereColor: '#ffcc44',
  },
} as PlanetData;

describe('TerraformingVisualService Venus cooling', () => {
  let lookup: TerraformingLookupService;
  let visuals: TerraformingVisualService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TerraformingLookupService,
        TerraformingVisualService,
        {
          provide: DataService,
          useValue: {
            getPlanet: () => VENUS_DATA,
            getTerraformingPlanet: () => PLANET_DATA,
          },
        },
        {
          provide: GameStateService,
          useValue: {
            terraforming: signal({ venus: TERRAFORMING_STATE }).asReadonly(),
            planets: signal({ venus: VENUS }).asReadonly(),
          },
        },
      ],
    });
    lookup = TestBed.inject(TerraformingLookupService);
    visuals = TestBed.inject(TerraformingVisualService);
  });

  it('uses the opening decision as the previous Venus phase', () => {
    expect(lookup.getPreviousPhaseData('venus', COOLING.order)?.id).toBe(OPENING.id);
  });

  it('keeps clouds and atmosphere hue continuous when cooling starts', () => {
    const result = visuals.compute('venus', TERRAFORMING_STATE.phaseStartYear);

    expect(result?.cloudOpacity).toBe(1);
    expect(result?.atmosphereColor).toBe('#c9a227');
  });

  it('gradually blends clouds and hue toward frozen blue', () => {
    const result = visuals.compute('venus', 2150);

    expect(result?.cloudOpacity).toBeCloseTo(0.95);
    expect(result?.atmosphereColor).toBe(lerpColor('#c9a227', '#9edcff', 0.5));
  });

  it('keeps the green layer hidden before vegetation exists', () => {
    const result = visuals.compute('venus', 2150);

    expect(result?.greenOpacity).toBe(0);
    expect(result?.greenGrowthRadius).toBe(0);
  });

  it('does not advance visuals while a phase waits for its required choice', () => {
    TestBed.resetTestingModule();
    const waitingState: PlanetTerraformingState = {
      ...TERRAFORMING_STATE,
      currentPhaseId: CO2_REMOVAL.id,
      activeChoiceIds: [],
      completedPhaseIds: [OPENING.id, COOLING.id],
      completedPhaseYears: { [OPENING.id]: 2033, [COOLING.id]: 2040 },
    };
    TestBed.configureTestingModule({
      providers: [
        TerraformingLookupService,
        TerraformingVisualService,
        {
          provide: DataService,
          useValue: {
            getPlanet: () => VENUS_DATA,
            getTerraformingPlanet: () => PLANET_DATA,
          },
        },
        {
          provide: GameStateService,
          useValue: {
            terraforming: signal({ venus: waitingState }).asReadonly(),
            planets: signal({ venus: VENUS }).asReadonly(),
          },
        },
      ],
    });

    const result = TestBed.inject(TerraformingVisualService).compute('venus', 2250);

    expect(result?.cloudOpacity).toBe(0.9);
    expect(result?.atmosphereColor).toBe('#9edcff');
  });
});

function makePhase(
  id: string,
  order: number,
  visuals: VisualTargetSet
): TerraformingPhase {
  return {
    id,
    name: id,
    order,
    planetId: 'venus',
    type: order === 0 ? 'opening_decision' : 'standard',
    narratorDescription: id,
    baseDurationYears: { min: 0, max: 0 },
    completionCriteria: { type: 'progress_fraction', threshold: 1 },
    prerequisitePhaseIds: [],
    choices: [],
    boosts: [],
    events: [],
    visualTargets: { default: visuals },
    conditionTargets: {},
  };
}
