import type {
  PlanetEnvironmentPatch, PlanetState, PlanetVisualParams,
} from '@app/core/models';

type Planets = Record<string, PlanetState>;

function updatePlanet(planets: Planets, id: string,
  update: (planet: PlanetState) => PlanetState): Planets {
  const planet = planets[id];
  return planet ? { ...planets, [id]: update(planet) } : planets;
}

export function applyChoice(planets: Planets, id: string, choiceId: string,
  permanent: boolean, year: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet, terraformingChoices: {
    ...planet.terraformingChoices, [choiceId]: { active: true, startedYear: year, permanent },
  } }));
}
export function updateVisuals(planets: Planets, id: string,
  params: Partial<PlanetVisualParams>): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet,
    visualParams: { ...planet.visualParams, ...params } }));
}
export function updateAtmosphere(planets: Planets, id: string,
  pressureDelta: number, temperatureDelta: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet,
    atmospherePressure: Math.max(0, planet.atmospherePressure + pressureDelta),
    temperatureCelsius: planet.temperatureCelsius + temperatureDelta }));
}
export function setProgress(planets: Planets, id: string, progress: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet, terraformingProgress: progress }));
}
export function advancePhase(planets: Planets, id: string): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet,
    terraformingPhase: planet.terraformingPhase + 1, terraformingProgress: 0 }));
}
export function lockChoices(planets: Planets, id: string, choiceIds: string[]): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet,
    lockedOutChoices: [...new Set([...planet.lockedOutChoices, ...choiceIds])] }));
}
export function setTransition(planets: Planets, id: string, start: number, end: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet,
    terraformStartYear: start, terraformEndYear: end }));
}
export function setRadiationYear(planets: Planets, id: string, year: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet, marsRadiationClearYear: year }));
}
export function updateEnvironment(planets: Planets, id: string,
  patch: PlanetEnvironmentPatch): Planets {
  const percent = (value: number | undefined): number | undefined =>
    value === undefined ? undefined : Math.max(0, Math.min(100, value));
  return updatePlanet(planets, id, (planet) => {
    const water = percent(patch.waterCoveragePercent) ?? planet.waterCoveragePercent ?? 0;
    const vegetation = percent(patch.vegetationCoveragePercent) ??
      planet.vegetationCoveragePercent ?? 0;
    const solarDay = patch.solarDayEarthDays === undefined
      ? planet.solarDayEarthDays
      : Math.max(0.01, patch.solarDayEarthDays);
    return {
      ...planet,
      ...patch,
      atmospherePressure: patch.atmospherePressure === undefined
        ? planet.atmospherePressure : Math.max(0, patch.atmospherePressure),
      waterCoveragePercent: water,
      oxygenPercent: percent(patch.oxygenPercent) ?? planet.oxygenPercent,
      carbonDioxidePercent: percent(patch.carbonDioxidePercent) ?? planet.carbonDioxidePercent,
      nitrogenPercent: percent(patch.nitrogenPercent) ?? planet.nitrogenPercent,
      windSpeedKmh: patch.windSpeedKmh === undefined
        ? planet.windSpeedKmh : Math.max(0, patch.windSpeedKmh),
      solarDayEarthDays: solarDay,
      vegetationCoveragePercent: vegetation,
      visualParams: {
        ...planet.visualParams,
        waterGrowthRadius: water / 100,
        waterOpacity: water > 0 ? 1 : 0,
        greenGrowthRadius: vegetation / 100,
        greenOpacity: vegetation > 0 ? 1 : 0,
        axisSpinSpeed: 1 / Math.max(0.01, solarDay ?? 1),
        axisRotationDirection: 'prograde',
      },
    };
  });
}
