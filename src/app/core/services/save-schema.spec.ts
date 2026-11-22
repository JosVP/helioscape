import { describe, expect, it } from 'vitest';
import { isCurrentSerializedGameState } from './save-schema';
import { currentSaveFixture } from './save.spec-fixtures';

describe('current save schema', () => {
  it('accepts a complete current-schema JSON round trip', () => {
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(currentSaveFixture())))).toBe(true);
  });

  it.each(['colonization', 'mercuryComponentDeliveries', 'jovianMoonMissions', 'gameYear'])(
    'rejects missing %s instead of supplying defaults', (key) => {
      const state: Record<string, unknown> = { ...currentSaveFixture() };
      delete state[key];
      expect(isCurrentSerializedGameState(state)).toBe(false);
    });

  it.each([null, [], '2040', Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid year %s', (gameYear) => {
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), gameYear })).toBe(false);
  });

  it('rejects malformed nested state even when all top-level keys exist', () => {
    for (const patch of [
      { colonization: {} }, { mercuryResources: {} }, { mercuryMiners: null },
      { colonization: { ...currentSaveFixture().colonization, mars: { settlements: null } } },
      { activeResearch: [null] }, { planets: { mars: {} } },
      { mercuryBuildQueue: [{ componentId: 'test', targetPlanet: 'venus' }] },
      { cultureEventQueue: [{ eventId: 'test' }] }, { gameSpeed: 3 },
      { planets: {} }, { planetUnlocks: {} },
      { terraforming: { mars: { currentPhaseId: 'test' } } },
    ]) expect(isCurrentSerializedGameState({ ...currentSaveFixture(), ...patch })).toBe(false);
  });

  it('rejects unknown persisted keys, including save versions', () => {
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), version: 1 })).toBe(false);
  });

  it('accepts active research, construction, transport and settlement state without dropping fields', () => {
    const state = currentSaveFixture();
    state.activeResearch = [{ trackId: 'test', planetId: 'earth', slotId: null,
      isPaused: false, startYear: 2040, elapsedBeforeStart: 2 }];
    state.mercuryBuildings = [{ id: 'building-1', buildingId: 'test', col: 1, row: 2,
      status: 'operational', buildProgressYears: 3, totalBuildYears: 3, commissionedYear: 2039 }];
    state.mercuryBuildQueue = [{ componentId: 'test', targetPlanet: 'venus',
      progressYears: 1, totalYears: 3, projectId: 'city-1' }];
    state.mercuryComponentDeliveries = [{ id: 'delivery-1', componentId: 'test',
      targetPlanet: 'venus', launchedYear: 2039, arrivalYear: 2042, projectId: 'city-1' }];
    state.cultureEventQueue = [{ eventId: 'test', queuedAtYear: 2040, priority: true, wasInterrupted: false }];
    state.colonization = { ...state.colonization, venus: { ...state.colonization.venus,
      earthSettlerTransits: [{ id: 'transit-1', settlers: 100, launchedYear: 2039,
        arrivalYear: 2042, propulsionMode: 'chemical' }],
      settlements: { 'city-1': { id: 'city-1', name: 'Test city', planetId: 'venus',
        regionId: null, plannedRegionId: null, type: 'cloud', foundedYear: 2039, population: 100,
        growthAnchorPopulation: 100, growthAnchorYear: 2039, developmentStage: 'pioneer',
        completedDevelopmentInvestments: 0, investedMercuryResources: state.resourceReservations,
        isCapital: true, cloudCityState: 'natural_buoyancy', transitionState: null } },
    } };
    expect(isCurrentSerializedGameState(state)).toBe(true);
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
  });
});