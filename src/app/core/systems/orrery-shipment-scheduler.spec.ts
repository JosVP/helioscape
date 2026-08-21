import type { SerializedGameState } from '@app/core/models';
import { describe, expect, it } from 'vitest';
import { buildActiveShipmentDots, buildLaunchWindowStates, resolveGlobalPropulsionMode } from './orrery-shipment-scheduler';
import { findMostRecentOpenLaunchYear } from './orrery-shipment-launch-window';
import { getHohmannTransferDurationYears } from './orrery-shipment-physics';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '@app/features/orrery/orrery-scene.config';

function makeState(overrides: Partial<SerializedGameState> = {}): Pick<SerializedGameState,
  'gameYear' | 'completedTechs' | 'planetUnlocks' | 'terraforming' | 'mercuryBuildQueue' |
  'mercuryComponentDeliveries'> {
  return {
    gameYear: 2033,
    completedTechs: [],
    planetUnlocks: {
      earth: { planetId: 'earth', status: 'unlocked', firedFlags: [] },
      mercury: { planetId: 'mercury', status: 'locked', firedFlags: [] },
      mars: { planetId: 'mars', status: 'unlocked', firedFlags: [] },
      venus: { planetId: 'venus', status: 'unlocked', firedFlags: [] },
    },
    terraforming: {
      earth: {
        planetId: 'earth', currentPhaseId: '', phaseStartYear: 2033, effectivePhaseDuration: 1,
        activeChoiceIds: [], activeBoostIds: [], activeAlwaysAvailableIds: [], venusOpeningDecision: null,
        sliderValues: {}, pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
        completedPhaseIds: [], stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
        actionDeliveries: [], waterLevelKm3: 0,
      },
      mars: {
        planetId: 'mars', currentPhaseId: '', phaseStartYear: 2033, effectivePhaseDuration: 1,
        activeChoiceIds: [], activeBoostIds: [], activeAlwaysAvailableIds: [], venusOpeningDecision: null,
        sliderValues: {}, pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
        completedPhaseIds: [], stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
        actionDeliveries: [], waterLevelKm3: 0,
      },
      venus: {
        planetId: 'venus', currentPhaseId: '', phaseStartYear: 2033, effectivePhaseDuration: 1,
        activeChoiceIds: [], activeBoostIds: [], activeAlwaysAvailableIds: [], venusOpeningDecision: null,
        sliderValues: {}, pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
        completedPhaseIds: [], stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
        actionDeliveries: [], waterLevelKm3: 0,
      },
    },
    mercuryBuildQueue: [],
    mercuryComponentDeliveries: [],
    ...overrides,
  };
}

describe('orrery shipment scheduler', () => {
  const fusionUnlockIds = ['earth_fusion_ignition_theory'];

  it('uses fusion propulsion when an authored unlock is complete', () => {
    expect(resolveGlobalPropulsionMode(['earth_fusion_ignition_theory'], fusionUnlockIds)).toBe('fusion');
    expect(resolveGlobalPropulsionMode([], fusionUnlockIds)).toBe('chemical');
  });

  it('stops green cargo once self sufficiency reaches the cutoff', () => {
    const dots = buildActiveShipmentDots(
      makeState(), { mars: 100, venus: 20 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(dots.some((dot) => dot.kind === 'cargo' && dot.destinationPlanetId === 'mars')).toBe(false);
  });

  it('increases materials route caps in later eras', () => {
    const early = buildActiveShipmentDots(makeState({
      gameYear: 2033,
      mercuryComponentDeliveries: Array.from({ length: 5 }, (_, index) => ({
        id: `laser-${index}`,
        componentId: `laser-${index}`,
        targetPlanet: 'mars',
        launchedYear: 2032,
        arrivalYear: 2035,
      })),
    }), { mars: 0, venus: 0 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    const late = buildActiveShipmentDots(makeState({
      gameYear: 2433,
      mercuryComponentDeliveries: Array.from({ length: 5 }, (_, index) => ({
        id: `laser-${index}`,
        componentId: `laser-${index}`,
        targetPlanet: 'mars',
        launchedYear: 2432,
        arrivalYear: 2435,
      })),
    }), { mars: 0, venus: 0 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    expect(late.filter((dot) => dot.kind === 'materials' && dot.destinationPlanetId === 'mars').length)
      .toBeGreaterThan(early.filter((dot) => dot.kind === 'materials' && dot.destinationPlanetId === 'mars').length);
  });

  it('uses ease-out motion for the Mercury-to-Europa component delivery', () => {
    const dots = buildActiveShipmentDots(makeState({
      mercuryComponentDeliveries: [{
        id: 'europa-fleet', componentId: 'moon_relocation_fleet', targetPlanet: 'europa',
        launchedYear: 2032, arrivalYear: 2035,
      }],
    }), { mars: 100, venus: 100 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);

    expect(dots.find((dot) => dot.id === 'mercury-delivery:europa-fleet')?.motionEasing).toBe('ease_out');
  });

  it('reports launch windows as always open once fusion transport is active', () => {
    const windows = buildLaunchWindowStates(
      2033, ['earth_fusion_ignition_theory'], fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(windows.every((windowState) => windowState.isOpen)).toBe(true);
    expect(windows.every((windowState) => windowState.currentAngleDeltaDegrees === null)).toBe(true);
  });

  it('keeps one cargo shipment identity through transit and does not replay after arrival', () => {
    const launchYear = findMarsLaunchYear();
    const duration = getHohmannTransferDurationYears(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', 'mars',
    );
    const atLaunch = buildActiveShipmentDots(makeState({ gameYear: launchYear }),
      { mars: 0, venus: 100 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    const inFlight = buildActiveShipmentDots(makeState({ gameYear: launchYear + 1 }),
      { mars: 0, venus: 100 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    const afterArrival = buildActiveShipmentDots(makeState({ gameYear: Math.ceil(launchYear + duration) }),
      { mars: 0, venus: 100 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    const launchDot = atLaunch.find((dot) => dot.kind === 'cargo');
    const flightDot = inFlight.find((dot) => dot.id === launchDot?.id);

    expect(launchDot?.id).toBe(flightDot?.id);
    expect(flightDot?.progress).toBeGreaterThan(launchDot?.progress ?? 0);
    expect(afterArrival.some((dot) => dot.id === launchDot?.id)).toBe(false);
  });

  it('launches one Dyson-panel shipment every four years', () => {
    const dots = buildActiveShipmentDots(
      makeState({ gameYear: 2033 }), { mars: 100, venus: 100 }, fusionUnlockIds,
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, true,
    ).filter((dot) => dot.kind === 'dyson_panel');

    expect(dots).toHaveLength(1);
    expect(dots[0]?.arrivalYear - dots[0]?.launchedYear).toBe(4);
    expect(dots[0]?.launchedYear).toBe(2033);
  });

  it('uses a fixed predicted arrival and linear timing for the Mercury mission', () => {
    const dots = buildActiveShipmentDots(makeState({
      planetUnlocks: {
        earth: { planetId: 'earth', status: 'unlocked', firedFlags: [] },
        mercury: {
          planetId: 'mercury', status: 'in_transit', firedFlags: [],
          transitStartYear: 2033, arrivalYear: 2037,
        },
        mars: { planetId: 'mars', status: 'locked', firedFlags: [] },
        venus: { planetId: 'venus', status: 'locked', firedFlags: [] },
      },
    }), { mars: 100, venus: 100 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    const mercuryMission = dots.find((dot) => dot.id === 'mission:earth:mercury');

    expect(mercuryMission?.arrivalPolicy).toBe('predicted');
    expect(mercuryMission?.motionEasing).toBe('linear');
  });
});

function findMarsLaunchYear(): number {
  const launchYear = findMostRecentOpenLaunchYear(
    'cargo:earth:mars', 'mars', 2100, 100, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
  );
  if (launchYear === null) throw new Error('No Mars launch year found');
  return launchYear;
}
