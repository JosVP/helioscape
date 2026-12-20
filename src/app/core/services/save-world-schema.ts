import { array, boolean, jsonValue, nullable, number, oneOf, optional, planetId,
  record, shape, strings, text } from './save-validation';

export const planet = shape({
  id: planetId, atmospherePressure: number, temperatureCelsius: number, terraformingPhase: number,
  terraformingProgress: number, terraformingChoices: record(shape({ active: boolean,
    startedYear: number, permanent: boolean })), lockedOutChoices: strings, population: number,
  waterCoveragePercent: optional(number), oxygenPercent: optional(number), carbonDioxidePercent: optional(number),
  nitrogenPercent: optional(number), windSpeedKmh: optional(number), solarDayEarthDays: optional(number),
  vegetationCoveragePercent: optional(number), hasBiodome: boolean,
  visualParams: shape({ waterGrowthRadius: number, waterOpacity: number, greenGrowthRadius: number,
    greenOpacity: number, lavaOpacity: number, lavaHueShift: number, cloudOpacity: number,
    atmosphereDensity: number, atmosphereColor: text, cloudRotationSpeed: number,
    axisSpinSpeed: number, axisRotationDirection: oneOf('prograde', 'retrograde'), cityLightsIntensity: number }),
  terraformStartYear: number, terraformEndYear: number, marsRadiationClearYear: optional(number),
});
export const unlock = shape({ planetId, status: oneOf('locked', 'mission_available', 'in_transit', 'unlocked'),
  missionId: optional(text), committedYear: optional(number), transitStartYear: optional(number),
  arrivalYear: optional(number), unlockedYear: optional(number), firedFlags: strings });
export const bio = shape({ currentPhaseIndex: number, phases: array(shape({
  status: oneOf('locked', 'available', 'running', 'complete', 'collapsed'), actionsTaken: strings,
  progressYears: number, durationYears: number, startedYear: number, completedYear: number,
})), odnBuilt: boolean, bioreactorBatchesActive: number, precipitationEnginesBuilt: number,
atmosphericCatalystShipsBuilt: number, requestsSent: strings, discoveredOrganisms: strings });
export const composer = shape({ planetId: text, slots: array(shape({ id: text,
  tier: oneOf('producer', 'decomposer', 'consumer_herbivore', 'consumer_omnivore', 'apex'),
  required: boolean, assignedOrganismId: nullable(text) })), committed: boolean,
  progressFraction: number, progressStartYear: number, progressDurationYears: number, firedMilestoneIds: strings });
export const terraforming = shape({
  planetId: text, currentPhaseId: text, phaseStartYear: number, effectivePhaseDuration: number,
  activeChoiceIds: strings, activeBoostIds: strings, activeAlwaysAvailableIds: strings,
  venusOpeningDecision: oneOf('wild', 'europa_impact', null), sliderValues: record(number),
  pendingPhaseEvent: nullable(shape({ eventId: text, phaseId: text, firedYear: number,
    deadlineYear: number, resolvedResponseId: nullable(text) })), firedPhaseEventIds: strings,
  crossPlanetFlagsSet: strings, completedPhaseIds: strings, completedPhaseYears: record(number),
  stateFlags: record(jsonValue),
  dysonShadeInTransit: array(shape({ orderedYear: number, panelCount: number, arrivalYear: number })),
  asteroidDeliveries: array(shape({ orderedYear: number, waterVolume: number, mineralCost: number, arrivalYear: number })),
  actionDeliveries: array(shape({ actionId: text, kind: oneOf('boost', 'option'), phaseId: optional(text),
    orderedYear: number, arrivalYear: number })), waterLevelKm3: number,
  controlledWater: nullable(shape({ capPercent: number, initialCoveragePercent: number,
    initialVolumeKm3: number, targetVolumeKm3: number })),
  phaseStartConditions: optional(shape({ temperatureCelsius: number, pressureAtm: number,
    oceanCoveragePercent: number, o2Percent: number, co2Percent: number, n2Percent: number, solarDayEarthDays: number })),
});