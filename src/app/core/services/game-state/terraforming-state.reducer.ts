import type {
  AsteroidDelivery, DysonShadeOrder, PendingPhaseEvent, PhysicalConditionTargets,
  PlanetTerraformingState, TerraformingActionDelivery,
} from '@app/core/models';

type TerraformingState = Record<string, PlanetTerraformingState>;

function updatePlanet(state: TerraformingState, id: string,
  update: (planet: PlanetTerraformingState) => PlanetTerraformingState): TerraformingState {
  const planet = state[id];
  if (!planet) return state;
  const next = update(planet);
  return next === planet ? state : { ...state, [id]: next };
}

function appendUnique(values: string[], value: string): string[] {
  return values.includes(value) ? values : [...values, value];
}

export function setPhase(state: TerraformingState, id: string, phaseId: string,
  year: number, duration: number, startConditions?: PhysicalConditionTargets): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet, currentPhaseId: phaseId,
    phaseStartYear: year, effectivePhaseDuration: duration,
    phaseStartConditions: startConditions }));
}

export function addChoice(state: TerraformingState, id: string, choiceId: string): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.activeChoiceIds.includes(choiceId)
    ? planet : { ...planet, activeChoiceIds: appendUnique(planet.activeChoiceIds, choiceId) });
}
export function addBoost(state: TerraformingState, id: string, boostId: string): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.activeBoostIds.includes(boostId)
    ? planet : { ...planet, activeBoostIds: appendUnique(planet.activeBoostIds, boostId) });
}
export function addAlwaysOption(state: TerraformingState, id: string, optionId: string): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.activeAlwaysAvailableIds.includes(optionId)
    ? planet : { ...planet, activeAlwaysAvailableIds: [...planet.activeAlwaysAvailableIds, optionId] });
}
export function queueActionDelivery(state: TerraformingState, id: string,
  delivery: TerraformingActionDelivery): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    actionDeliveries: [...planet.actionDeliveries, delivery] }));
}
export function removeActionDelivery(state: TerraformingState, id: string,
  delivery: TerraformingActionDelivery): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    actionDeliveries: planet.actionDeliveries.filter((item) => item !== delivery) }));
}
export function setOpeningDecision(state: TerraformingState,
  decision: 'wild' | 'europa_impact'): TerraformingState {
  return updatePlanet(state, 'venus', (planet) => ({ ...planet, venusOpeningDecision: decision }));
}
export function setSlider(state: TerraformingState, id: string, sliderId: string,
  value: number): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    sliderValues: { ...planet.sliderValues, [sliderId]: value } }));
}
export function setPhaseEvent(state: TerraformingState, id: string,
  event: PendingPhaseEvent | null): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet, pendingPhaseEvent: event }));
}
export function resolvePhaseEvent(state: TerraformingState, id: string,
  responseId: string): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.pendingPhaseEvent
    ? { ...planet, pendingPhaseEvent: { ...planet.pendingPhaseEvent, resolvedResponseId: responseId } }
    : planet);
}
export function addCrossPlanetFlag(state: TerraformingState, id: string, flag: string): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.crossPlanetFlagsSet.includes(flag)
    ? planet : { ...planet, crossPlanetFlagsSet: [...planet.crossPlanetFlagsSet, flag] });
}
export function completePhase(state: TerraformingState, id: string, phaseId: string,
  completedYear: number): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.completedPhaseIds.includes(phaseId)
    ? planet : { ...planet, completedPhaseIds: [...planet.completedPhaseIds, phaseId],
      completedPhaseYears: { ...planet.completedPhaseYears, [phaseId]: completedYear } });
}
export function addFiredEvent(state: TerraformingState, id: string, eventId: string): TerraformingState {
  return updatePlanet(state, id, (planet) => planet.firedPhaseEventIds.includes(eventId)
    ? planet : { ...planet, firedPhaseEventIds: [...planet.firedPhaseEventIds, eventId] });
}
export function setStateFlag(state: TerraformingState, id: string, key: string,
  value: unknown): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    stateFlags: { ...planet.stateFlags, [key]: value } }));
}
export function setEffectiveDuration(state: TerraformingState, id: string,
  duration: number): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    effectivePhaseDuration: Math.max(1, duration) }));
}
export function queueShade(state: TerraformingState, order: DysonShadeOrder): TerraformingState {
  return updatePlanet(state, 'venus', (planet) => ({ ...planet,
    dysonShadeInTransit: [...planet.dysonShadeInTransit, order] }));
}
export function applyShade(state: TerraformingState, id: string, count: number): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet, sliderValues: {
    ...planet.sliderValues, dyson_shade: (planet.sliderValues['dyson_shade'] ?? 0) + count,
  } }));
}
export function removeShades(state: TerraformingState, id: string, year: number): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    dysonShadeInTransit: planet.dysonShadeInTransit.filter((order) => order.arrivalYear > year) }));
}
export function queueAsteroid(state: TerraformingState, id: string,
  delivery: AsteroidDelivery): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    asteroidDeliveries: [...planet.asteroidDeliveries, delivery] }));
}
export function applyAsteroid(state: TerraformingState, id: string, volume: number): TerraformingState {
  return applyWaterDelivery(state, id, volume);
}
export function applyWaterDelivery(
  state: TerraformingState, id: string, volume: number,
): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    waterLevelKm3: planet.waterLevelKm3 + volume }));
}
export function removeAsteroids(state: TerraformingState, id: string, year: number): TerraformingState {
  return updatePlanet(state, id, (planet) => ({ ...planet,
    asteroidDeliveries: planet.asteroidDeliveries.filter((delivery) => delivery.arrivalYear > year) }));
}
