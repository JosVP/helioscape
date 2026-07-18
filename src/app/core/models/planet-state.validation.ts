import type { PlanetState } from './planet.model';
import {
  isNonNegative, isPlanetId, type ValidationResult, validateProgress, validateYearRange,
  VALID_ROTATION_DIRECTIONS,
} from './planet-validation-common';
import { validateVisualParams } from './planet-visual.validation';

export function validatePlanetState(state: PlanetState): ValidationResult {
  const errors: string[] = [];
  if (!isPlanetId(state.id)) errors.push(`Invalid planet ID: ${state.id}`);
  errors.push(...validateProgress(state.terraformingProgress).errors);
  errors.push(...validateYearRange(state.terraformStartYear, state.terraformEndYear).errors);
  if (!isNonNegative(state.atmospherePressure)) {
    errors.push(`atmospherePressure cannot be negative (got ${state.atmospherePressure})`);
  }
  if (!isNonNegative(state.population)) errors.push(`population cannot be negative (got ${state.population})`);
  if (state.population % 1 !== 0) errors.push(`population should be an integer (got ${state.population})`);
  if (!Number.isInteger(state.terraformingPhase) || state.terraformingPhase < 0) {
    errors.push(`terraformingPhase must be non-negative integer (got ${state.terraformingPhase})`);
  }
  errors.push(...validateVisualParams(state.visualParams).errors);
  if (state.terraformingChoices) {
    const prototype = Object.getPrototypeOf(state.terraformingChoices);
    if (prototype !== Object.prototype && prototype !== null) {
      errors.push('terraformingChoices contains dangerous key: __proto__');
    }
    for (const key of Object.keys(state.terraformingChoices)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) {
        errors.push(`terraformingChoices contains dangerous key: ${key}`);
      }
    }
  }
  if (new Set(state.lockedOutChoices).size !== state.lockedOutChoices.length) {
    errors.push('lockedOutChoices contains duplicate entries');
  }
  return { valid: errors.length === 0, errors };
}

export function sanitizePlanetState(state: PlanetState): PlanetState {
  const clamp = (value: number): number => Math.max(0, Math.min(1, value));
  return {
    ...state,
    terraformingProgress: clamp(state.terraformingProgress),
    atmospherePressure: Math.max(0, state.atmospherePressure),
    population: Math.max(0, Math.floor(state.population)),
    terraformingPhase: Math.max(0, Math.floor(state.terraformingPhase)),
    visualParams: {
      ...state.visualParams,
      waterOpacity: clamp(state.visualParams.waterOpacity),
      greenOpacity: clamp(state.visualParams.greenOpacity),
      lavaOpacity: clamp(state.visualParams.lavaOpacity),
      lavaHueShift: clamp(state.visualParams.lavaHueShift),
      cloudOpacity: clamp(state.visualParams.cloudOpacity),
      waterGrowthRadius: Math.max(0, state.visualParams.waterGrowthRadius),
      greenGrowthRadius: Math.max(0, state.visualParams.greenGrowthRadius),
      atmosphereDensity: Math.max(0, state.visualParams.atmosphereDensity),
      cloudRotationSpeed: Math.max(0, state.visualParams.cloudRotationSpeed),
      axisSpinSpeed: Math.max(0, state.visualParams.axisSpinSpeed),
      axisRotationDirection: VALID_ROTATION_DIRECTIONS.includes(state.visualParams.axisRotationDirection)
        ? state.visualParams.axisRotationDirection : 'prograde',
      cityLightsIntensity: Math.max(0, state.visualParams.cityLightsIntensity),
    },
    lockedOutChoices: [...new Set(state.lockedOutChoices)],
  };
}
