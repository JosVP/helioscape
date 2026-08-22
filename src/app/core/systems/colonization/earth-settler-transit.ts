import type {
  ColonizationSharedData, EarthSettlerTransit, PlanetColonizationState,
} from '@app/core/models';

export interface EarthSettlerTransitAdvance {
  readonly state: PlanetColonizationState;
  readonly arrivedSettlers: number;
}

export function advanceEarthSettlerTransits(state: PlanetColonizationState, year: number,
  tuning: ColonizationSharedData, fusionTransportReady: boolean): EarthSettlerTransitAdvance {
  const route = tuning.earthSettlerRoutes.find((item) => item.destinationPlanetId === state.planetId);
  if (!state.isUnlocked || !route) return { state, arrivedSettlers: 0 };
  const arrivals = state.earthSettlerTransits.filter((transit) => transit.arrivalYear <= year);
  let earthSettlerReserve = state.earthSettlerReserve;
  let earthSettlerQueue = state.earthSettlerQueue;
  let transits = state.earthSettlerTransits.filter((transit) => transit.arrivalYear > year);

  if (fusionTransportReady) {
    earthSettlerQueue += earthSettlerReserve;
    earthSettlerReserve = 0;
    if (earthSettlerQueue > 0) {
      transits = [...transits, createTransit(state.planetId, earthSettlerQueue, year,
        route.fusionTransitYears, 'fusion')];
      earthSettlerQueue = 0;
    }
  } else {
    earthSettlerQueue += earthSettlerReserve;
    earthSettlerReserve = 0;
  }
  if (!fusionTransportReady && earthSettlerQueue > 0 && isChemicalDepartureYear(year,
    route.chemicalLaunchIntervalYears, route.chemicalLaunchOffsetYears)) {
    transits = [...transits, createTransit(state.planetId, earthSettlerQueue, year,
      route.chemicalTransitYears, 'chemical')];
    earthSettlerQueue = 0;
  }

  const arrivedSettlers = arrivals.reduce((total, transit) => total + transit.settlers, 0);
  return { arrivedSettlers, state: { ...state, earthSettlerReserve, earthSettlerQueue,
    earthSettlerTransits: transits.sort((left, right) => left.arrivalYear - right.arrivalYear) } };
}

export function getEarthSettlerTransitEventYears(state: PlanetColonizationState, targetYear: number,
  tuning: ColonizationSharedData, fusionTransportReady: boolean,
  grantYears: readonly number[]): number[] {
  const route = tuning.earthSettlerRoutes.find((item) => item.destinationPlanetId === state.planetId);
  if (!state.isUnlocked || !route) return [];
  const arrivalYears = state.earthSettlerTransits
    .map((transit) => transit.arrivalYear)
    .filter((year) => year > state.lastSimulatedYear && year <= targetYear);
  const departureYears = fusionTransportReady ? grantYears : getChemicalDepartureYears(
    state.lastSimulatedYear, targetYear, route.chemicalLaunchIntervalYears,
    route.chemicalLaunchOffsetYears);
  const transitYears = departureYears.map((year) => year + (fusionTransportReady
    ? route.fusionTransitYears : route.chemicalTransitYears));
  return [...new Set([...arrivalYears, ...departureYears, ...transitYears])]
    .filter((year) => year <= targetYear);
}

export function getNextChemicalDepartureYear(currentYear: number, intervalYears: number,
  offsetYears: number): number {
  const remainder = modulo(currentYear - offsetYears, intervalYears);
  return remainder === 0 ? currentYear : currentYear + intervalYears - remainder;
}

function isChemicalDepartureYear(year: number, intervalYears: number, offsetYears: number): boolean {
  return modulo(year - offsetYears, intervalYears) === 0;
}

function getChemicalDepartureYears(startYear: number, targetYear: number, intervalYears: number,
  offsetYears: number): number[] {
  const years: number[] = [];
  for (let year = getNextChemicalDepartureYear(startYear + 1, intervalYears, offsetYears);
       year <= targetYear; year += intervalYears) years.push(year);
  return years;
}

function createTransit(planetId: string, settlers: number, launchedYear: number,
  durationYears: number, propulsionMode: EarthSettlerTransit['propulsionMode']): EarthSettlerTransit {
  return { id: `earth-settlers:${planetId}:${launchedYear}`, settlers, launchedYear,
    arrivalYear: launchedYear + durationYears, propulsionMode };
}

function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}