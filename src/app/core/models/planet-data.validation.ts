import type { PlanetData, PlanetDossierData, PlanetUnlockDefinition } from './planet.model';
import {
  isPlanetId, isValidHexColor, type ValidationResult, VALID_ROTATION_DIRECTIONS,
} from './planet-validation-common';
import { validateVisualData } from './planet-visual.validation';

export function validatePlanetData(data: PlanetData): ValidationResult {
  const errors: string[] = [];
  if (!isPlanetId(data.id)) errors.push(`Invalid planet ID: ${data.id}`);
  if (!data.displayName || typeof data.displayName !== 'string') {
    errors.push('displayName must be a non-empty string');
  }
  errors.push(...validateUnlock(data.unlock).errors);
  if (!isValidHexColor(data.initialState.atmosphereColor)) {
    errors.push(`initialState.atmosphereColor must be valid hex color (got ${data.initialState.atmosphereColor})`);
  }
  if (!VALID_ROTATION_DIRECTIONS.includes(data.initialState.axisRotationDirection)) {
    errors.push(
      `initialState.axisRotationDirection must be prograde or retrograde (got ${data.initialState.axisRotationDirection})`,
    );
  }
  if (!Number.isFinite(data.initialState.cloudOpacity)
    || data.initialState.cloudOpacity < 0 || data.initialState.cloudOpacity > 1) {
    errors.push(`initialState.cloudOpacity must be in [0,1] range (got ${data.initialState.cloudOpacity})`);
  }
  if (data.dossier) errors.push(...validateDossier(data.dossier).errors);
  errors.push(...validateVisualData(data.visual, data.id).errors);
  return { valid: errors.length === 0, errors };
}

function validateDossier(dossier: PlanetDossierData): ValidationResult {
  const errors: string[] = [];
  const requiredStrings = [
    dossier.subtitle,
    dossier.summary,
    dossier.systemDesignation,
    dossier.nextMilestone,
    dossier.currentProject.name,
    dossier.currentProject.description,
  ];
  if (requiredStrings.some((value) => typeof value !== 'string' || value.length === 0)) {
    errors.push('dossier text fields must be non-empty strings');
  }
  if (dossier.stageLabels.length !== 5) {
    errors.push('dossier.stageLabels must contain five stages');
  }
  if (dossier.stageIcons.length !== dossier.stageLabels.length) {
    errors.push('dossier.stageIcons must match dossier.stageLabels');
  }
  if (!Number.isInteger(dossier.terraformingStage)
    || dossier.terraformingStage < 0
    || dossier.terraformingStage >= dossier.stageLabels.length) {
    errors.push('dossier.terraformingStage must reference a valid stage');
  }
  const ratios = [
    dossier.gravityEarthG,
    dossier.magneticFieldPercent,
    dossier.radiationIndex,
    dossier.currentProject.progressPercent,
    dossier.currentProject.remainingYears,
    dossier.currentProject.energyGw,
  ];
  if (ratios.some((value) => !Number.isFinite(value) || value < 0)) {
    errors.push('dossier numeric fields must be finite non-negative numbers');
  }
  if (dossier.radiationIndex > 1 || dossier.currentProject.progressPercent > 100) {
    errors.push('dossier ratios and progress exceed their supported range');
  }
  return { valid: errors.length === 0, errors };
}

function validateUnlock(unlock: PlanetUnlockDefinition): ValidationResult {
  const errors: string[] = [];
  switch (unlock.type) {
    case 'start_unlocked': break;
    case 'mission':
      if (!unlock.missionId || typeof unlock.missionId !== 'string') {
        errors.push('unlock.missionId must be a non-empty string');
      }
      if (!Number.isInteger(unlock.transitYears) || unlock.transitYears < 0) {
        errors.push(`unlock.transitYears must be a non-negative integer (got ${unlock.transitYears})`);
      }
      if (unlock.arrivalEventId !== undefined && typeof unlock.arrivalEventId !== 'string') {
        errors.push('unlock.arrivalEventId must be a string when present');
      }
      break;
    case 'phase':
      if (!isPlanetId(unlock.planetId)) {
        errors.push(`unlock.planetId must be a valid planet ID (got ${unlock.planetId})`);
      }
      if (!Number.isInteger(unlock.phase) || unlock.phase < 0) {
        errors.push(`unlock.phase must be a non-negative integer (got ${unlock.phase})`);
      }
      if (unlock.minOperationalYears !== undefined
        && (!Number.isInteger(unlock.minOperationalYears) || unlock.minOperationalYears < 0)) {
        errors.push(`unlock.minOperationalYears must be a non-negative integer (got ${unlock.minOperationalYears})`);
      }
      validateOptionalStrings(unlock, errors);
      break;
    case 'year':
      if (!Number.isInteger(unlock.year) || unlock.year < 0) {
        errors.push(`unlock.year must be a non-negative integer (got ${unlock.year})`);
      }
      validateOptionalStrings(unlock, errors);
      break;
    default:
      errors.push('unlock.type must be start_unlocked, mission, phase, or year');
  }
  return { valid: errors.length === 0, errors };
}

function validateOptionalStrings(unlock: { eventId?: string; setFlag?: string }, errors: string[]): void {
  if (unlock.eventId !== undefined && typeof unlock.eventId !== 'string') {
    errors.push('unlock.eventId must be a string when present');
  }
  if (unlock.setFlag !== undefined && typeof unlock.setFlag !== 'string') {
    errors.push('unlock.setFlag must be a string when present');
  }
}
