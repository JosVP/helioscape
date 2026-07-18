import type { PlanetState, PlanetVisualParams } from '@app/core/models';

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
export function setWaterCoverage(planets: Planets, value: number): Planets {
  return updatePlanet(planets, 'venus', (planet) => ({ ...planet,
    waterCoveragePercent: Math.max(0, Math.min(100, value)) }));
}
export function setSolarDay(planets: Planets, earthDays: number): Planets {
  return updatePlanet(planets, 'venus', (planet) => ({ ...planet, solarDayEarthDays: earthDays }));
}
export function setTemperature(planets: Planets, id: string, celsius: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet, temperatureCelsius: celsius }));
}
export function setAtmosphere(planets: Planets, id: string, atmosphere: number): Planets {
  return updatePlanet(planets, id, (planet) => ({ ...planet,
    atmospherePressure: Math.max(0, atmosphere) }));
}
