import type {
  EuropaImpactMissionState,
  OrreryInfrastructurePreset,
  PlanetBioState,
  PlanetTerraformingState,
} from '@app/core/models';
import { describe, expect, it } from 'vitest';
import {
  getEuropaDebrisHaloOpacity,
  isMarsLaserWarmingActive,
  isOrreryInfrastructureActive,
  type OrreryInfrastructureSnapshot,
} from './orrery-infrastructure-visibility';

const TERRAFORMING = {
  planetId: 'mars',
  currentPhaseId: 'mars_phase_1_warming',
  phaseStartYear: 2030,
  effectivePhaseDuration: 100,
  activeChoiceIds: ['mars_p1_orbital_lasers'],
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
} satisfies PlanetTerraformingState;

const BIO = {
  currentPhaseIndex: 3,
  phases: [
    {
      status: 'complete',
      actionsTaken: [],
      progressYears: 20,
      durationYears: 20,
      startedYear: 0,
      completedYear: 20,
    },
    {
      status: 'complete',
      actionsTaken: [],
      progressYears: 20,
      durationYears: 20,
      startedYear: 20,
      completedYear: 40,
    },
    {
      status: 'complete',
      actionsTaken: [],
      progressYears: 20,
      durationYears: 20,
      startedYear: 40,
      completedYear: 60,
    },
    {
      status: 'running',
      actionsTaken: [],
      progressYears: 5,
      durationYears: 20,
      startedYear: 60,
      completedYear: 0,
    },
  ],
  odnBuilt: false,
  bioreactorBatchesActive: 0,
  precipitationEnginesBuilt: 1,
  atmosphericCatalystShipsBuilt: 0,
  requestsSent: [],
  discoveredOrganisms: [],
} satisfies PlanetBioState;

const SNAPSHOT: OrreryInfrastructureSnapshot = {
  terraforming: { mars: TERRAFORMING },
  earthFlags: { 'terraforming_infrastructure:mars:skyhook': true },
  bioPhases: { mars: BIO },
};

function preset(activation: OrreryInfrastructurePreset['activation']): OrreryInfrastructurePreset {
  return {
    id: 'test',
    anchorId: 'mars',
    archetype: 'station',
    activation,
    orbitRadiusFactor: 2,
    orbitAngleDegrees: 0,
    inclinationDegrees: 0,
    scale: 1,
    color: '#fff',
    panelTexture: '/panel.svg',
  };
}

describe('orrery infrastructure visibility', () => {
  it('uses authoritative choice, completion flag, and bio state', () => {
    expect(
      isOrreryInfrastructureActive(
        preset({ type: 'choice', id: 'mars_p1_orbital_lasers' }),
        SNAPSHOT
      )
    ).toBe(true);
    expect(
      isOrreryInfrastructureActive(
        preset({ type: 'infrastructure', componentId: 'skyhook' }),
        SNAPSHOT
      )
    ).toBe(true);
    expect(
      isOrreryInfrastructureActive(
        preset({ type: 'infrastructure-all', componentIds: ['skyhook', 'laser_power_receiver'] }),
        SNAPSHOT
      )
    ).toBe(false);
    expect(
      isOrreryInfrastructureActive(
        preset({ type: 'infrastructure-all', componentIds: ['skyhook'] }),
        SNAPSHOT
      )
    ).toBe(true);
    expect(
      isOrreryInfrastructureActive(
        preset({
          type: 'bio',
          field: 'precipitationEnginesBuilt',
          activePhaseIndexes: [3],
        }),
        SNAPSHOT
      )
    ).toBe(true);
    expect(
      isOrreryInfrastructureActive(
        preset({ type: 'bio', field: 'odnBuilt', activePhaseIndexes: [3] }),
        SNAPSHOT
      )
    ).toBe(false);
    expect(
      isOrreryInfrastructureActive(
        preset({
          type: 'bio',
          field: 'precipitationEnginesBuilt',
          activePhaseIndexes: [2],
        }),
        SNAPSHOT
      )
    ).toBe(false);
  });

  it('shows the laser beam only during the active laser-warming phase', () => {
    expect(isMarsLaserWarmingActive(SNAPSHOT)).toBe(true);
    expect(
      isMarsLaserWarmingActive({
        ...SNAPSHOT,
        terraforming: {
          mars: { ...TERRAFORMING, currentPhaseId: 'mars_phase_2_atmosphere' },
        },
      })
    ).toBe(false);
  });

  it('hands an old shade off when its replacement action activates', () => {
    const shade = {
      ...preset({ type: 'choice', id: 'venus_p1_dedicated_mirror' }),
      anchorId: 'venus',
      deactivatedByActionIds: ['venus_aa_daynight_mirrors'],
    };
    const venus = {
      ...TERRAFORMING,
      planetId: 'venus',
      activeChoiceIds: ['venus_p1_dedicated_mirror'],
      activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'],
    };
    expect(isOrreryInfrastructureActive(shade, {
      ...SNAPSHOT,
      terraforming: { venus },
    })).toBe(false);
  });
});

describe('getEuropaDebrisHaloOpacity', () => {
  const mission: EuropaImpactMissionState = {
    moonId: 'europa',
    status: 'destroyed',
    destinationPlanetId: 'venus',
    departureYear: 2040,
    arrivalYear: 2100,
  };

  it('holds for 50 years and fades out by year 100', () => {
    expect(getEuropaDebrisHaloOpacity(2100, mission)).toBe(1);
    expect(getEuropaDebrisHaloOpacity(2150, mission)).toBe(1);
    expect(getEuropaDebrisHaloOpacity(2175, mission)).toBe(0.5);
    expect(getEuropaDebrisHaloOpacity(2200, mission)).toBe(0);
  });

  it('stays hidden before impact and for non-destroyed Europa', () => {
    expect(getEuropaDebrisHaloOpacity(2099, mission)).toBe(0);
    expect(getEuropaDebrisHaloOpacity(2150, { ...mission, status: 'in_transit' })).toBe(0);
  });
});
