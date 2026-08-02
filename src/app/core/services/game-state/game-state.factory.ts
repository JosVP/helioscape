import type { PlanetData, PlanetState, PlanetUnlockState } from '@app/core/models';
import { INITIAL_YEAR } from './game-state.defaults';

export function createInitialPlanets(planets: PlanetData[]): Record<string, PlanetState> {
  return Object.fromEntries(planets.map((planet) => [planet.id, {
    id: planet.id,
    atmospherePressure: planet.initialState.atmospherePressure,
    temperatureCelsius: planet.initialState.temperatureCelsius,
    terraformingPhase: planet.initialState.terraformingPhase,
    terraformingProgress: 0,
    terraformingChoices: {},
    lockedOutChoices: [],
    population: 0,
    waterCoveragePercent: planet.initialState.waterCoveragePercent,
    oxygenPercent: planet.initialState.oxygenPercent,
    carbonDioxidePercent: planet.initialState.carbonDioxidePercent,
    nitrogenPercent: planet.initialState.nitrogenPercent,
    windSpeedKmh: planet.initialState.windSpeedKmh,
    solarDayEarthDays: planet.initialState.solarDayEarthDays,
    vegetationCoveragePercent: planet.id === 'earth' ? 60 : 0,
    hasBiodome: false,
    visualParams: {
      waterGrowthRadius: (planet.initialState.waterCoveragePercent ?? 0) / 100,
      waterOpacity: (planet.initialState.waterCoveragePercent ?? 0) > 0 ? 1 : 0,
      greenGrowthRadius: planet.id === 'earth' ? 0.6 : 0,
      greenOpacity: planet.id === 'earth' ? 1 : 0,
      lavaOpacity: 0,
      lavaHueShift: 0,
      cloudOpacity: planet.initialState.cloudOpacity,
      atmosphereDensity: planet.initialState.atmosphereDensity,
      atmosphereColor: planet.initialState.atmosphereColor,
      cloudRotationSpeed: planet.initialState.cloudRotationSpeed,
      axisSpinSpeed: planet.initialState.axisSpinSpeed,
      axisRotationDirection: planet.initialState.axisRotationDirection,
      cityLightsIntensity: planet.id === 'earth' && planet.visual.layerTextures['cityLights']
        ? 1 : 0,
    },
    terraformStartYear: INITIAL_YEAR,
    terraformEndYear: INITIAL_YEAR,
    marsRadiationClearYear: 0,
  } satisfies PlanetState]));
}

export function createInitialPlanetUnlocks(planets: PlanetData[]): Record<string, PlanetUnlockState> {
  return Object.fromEntries(planets.map((planet) => {
    const unlock = planet.unlock;
    const state: PlanetUnlockState = unlock.type === 'start_unlocked'
      ? { planetId: planet.id, status: 'unlocked', unlockedYear: INITIAL_YEAR, firedFlags: [] }
      : {
        planetId: planet.id,
        status: unlock.type === 'mission' ? 'mission_available' : 'locked',
        missionId: unlock.type === 'mission' ? unlock.missionId : undefined,
        firedFlags: [],
      };
    return [planet.id, state];
  }));
}
