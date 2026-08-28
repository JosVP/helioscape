import type { SerializedGameState } from '@app/core/models';
import { describe, expect, it } from 'vitest';
import { buildActiveShipmentDots, buildLaunchWindowStates, resolveGlobalPropulsionMode } from './orrery-shipment-scheduler';
import { findMostRecentOpenLaunchYear } from './orrery-shipment-launch-window';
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
  const fusionUnlockIds = ['earth_fusion_drives'];

  it('uses fusion propulsion when an authored unlock is complete', () => {
    expect(resolveGlobalPropulsionMode(['earth_fusion_drives'], fusionUnlockIds)).toBe('fusion');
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
        id: 'europa-fleet', componentId: 'europa_guidance_fleet', targetPlanet: 'europa',
        launchedYear: 2032, arrivalYear: 2035,
      }],
    }), { mars: 100, venus: 100 }, fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS);

    expect(dots.find((dot) => dot.id === 'mercury-delivery:europa-fleet')?.motionEasing).toBe('ease_out');
  });

  it('does not report Earth launch windows once fusion transport is active', () => {
    const windows = buildLaunchWindowStates(
      2033, ['earth_fusion_drives'], fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(windows).toEqual([]);
  });

  it('uses the configured orbital alignment windows for both inner-world routes', () => {
    const marsLaunchYear = findMostRecentOpenLaunchYear(
      'cargo:earth:mars', 'mars', 2100, 100, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    const venusLaunchYear = findMostRecentOpenLaunchYear(
      'cargo:earth:venus', 'venus', 2100, 100, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(marsLaunchYear).not.toBeNull();
    expect(venusLaunchYear).not.toBeNull();

    const mars = buildLaunchWindowStates(
      marsLaunchYear ?? 0, [], fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    )
      .find((windowState) => windowState.routeId === 'cargo:earth:mars');
    const venus = buildLaunchWindowStates(
      venusLaunchYear ?? 0, [], fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    )
      .find((windowState) => windowState.routeId === 'cargo:earth:venus');

    expect(mars?.isOpen).toBe(true);
    expect(venus?.isOpen).toBe(true);
    expect(buildLaunchWindowStates(
      (marsLaunchYear ?? 0) + 1, [], fusionUnlockIds, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    )
      .find((windowState) => windowState.routeId === 'cargo:earth:mars')?.isOpen).toBe(false);
  });

  it('renders an aligned Earth cargo dot only for populated destinations', () => {
    const state = makeState({ gameYear: 2083, colonization: makeColonization(true) });
    const dots = buildActiveShipmentDots(state, { mars: 0, venus: 100 }, fusionUnlockIds,
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    expect(dots.find((dot) => dot.kind === 'cargo' && dot.destinationPlanetId === 'mars')).toMatchObject({
      kind: 'cargo', propulsionMode: 'chemical', originPlanetId: 'earth', destinationPlanetId: 'mars',
    });

    const unseeded = buildActiveShipmentDots(makeState({ gameYear: 2083,
      colonization: makeColonization(false) }), { mars: 0, venus: 100 }, fusionUnlockIds,
    ORRERY_SHIPMENT_ORBIT_DEFINITIONS);
    expect(unseeded.some((dot) => dot.kind === 'cargo')).toBe(false);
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

function makeColonization(hasPopulation: boolean): SerializedGameState['colonization'] {
  const settlements: SerializedGameState['colonization']['mars']['settlements'] = hasPopulation ? {
    mars_city: {
      id: 'mars_city', name: 'Mars City', planetId: 'mars' as const, regionId: 'mars_elysium',
      plannedRegionId: null, type: 'surface' as const, foundedYear: 2033, population: 1,
      growthAnchorPopulation: 1, growthAnchorYear: 2033, developmentStage: 'pioneer' as const,
      completedDevelopmentInvestments: 0, investedMercuryResources: { commonOre: 0,
        rareMetals: 0, polarVolatiles: 0 }, isCapital: true, cloudCityState: null,
      transitionState: null,
    },
  } : {};
  const mars = {
    planetId: 'mars' as const, isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'] as const, availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0,
    earthSettlerTransits: [{ id: 'earth-settlers:mars:2043', settlers: 60_000,
      launchedYear: 2043, arrivalYear: 2047, propulsionMode: 'chemical' as const }],
    settlements, commitments: [], lastSimulatedYear: 2044, lastSettlerGrantYear: 2044,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudCityProjects: {},
    historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null },
  };
  return { mars, venus: { ...mars, planetId: 'venus', earthSettlerTransits: [], settlements: {} } };
}
