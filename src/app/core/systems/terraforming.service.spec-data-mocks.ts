import { Subject } from 'rxjs';
import type { CultureEventRequest } from '@app/core/models';
import { vi } from 'vitest';
import { makePhase } from './terraforming.service.spec-fixtures';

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
        moonId: 'europa',
        costMultiplier: 1,
        lifeAssessment: 'Life is unknown.',
        solarDayEarthDays: { min: 2, max: 8 },
        coolingExtensionYears: 20,
        temperatureIncreaseCelsius: 60,
        atmospherePressureDeltaAtm: 5,
        waterCoveragePercent: { min: 40, max: 45 },
      },
    }],
  };

  return {
    getMercuryComponent: vi.fn((id: string) => id === 'moon_relocation_fleet' ? {
      id,
      cost: { commonOre: 65, rareMetals: 90, polarVolatiles: 10 },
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
    cultureEventRequested$: new Subject<CultureEventRequest>(),
  };
}