import type { PlanetId, PlanetVisualData, PlanetVisualParams } from './planet.model';
import {
  isNonNegative, isValidHexColor, isValidNormalized, isValidUvCoordinate,
  type ValidationResult, VALID_ROTATION_DIRECTIONS,
} from './planet-validation-common';

export function validateVisualParams(params: PlanetVisualParams): ValidationResult {
  const errors: string[] = [];
  const normalized: (keyof PlanetVisualParams)[] = [
    'waterOpacity', 'greenOpacity', 'lavaOpacity', 'lavaHueShift', 'cloudOpacity',
  ];
  const nonNegative: (keyof PlanetVisualParams)[] = [
    'waterGrowthRadius', 'greenGrowthRadius', 'atmosphereDensity', 'cloudRotationSpeed',
    'axisSpinSpeed', 'cityLightsIntensity',
  ];
  for (const field of normalized) {
    const value = params[field];
    if (typeof value === 'number' && !isValidNormalized(value)) {
      errors.push(`${field} must be in [0,1] range (got ${value})`);
    }
  }
  for (const field of nonNegative) {
    const value = params[field];
    if (typeof value === 'number' && !isNonNegative(value)) {
      errors.push(`${field} must be non-negative (got ${value})`);
    }
  }
  if (!isValidHexColor(params.atmosphereColor)) {
    errors.push(`atmosphereColor must be valid hex color (got ${params.atmosphereColor})`);
  }
  if (!VALID_ROTATION_DIRECTIONS.includes(params.axisRotationDirection)) {
    errors.push(`axisRotationDirection must be prograde or retrograde (got ${params.axisRotationDirection})`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateVisualData(data: PlanetVisualData, planetId: PlanetId): ValidationResult {
  const errors: string[] = [];
  if (!isValidHexColor(data.baseColor)) errors.push(`baseColor must be valid hex color (got ${data.baseColor})`);
  if (data.axialTiltDegrees !== undefined && (!Number.isFinite(data.axialTiltDegrees)
    || data.axialTiltDegrees < 0 || data.axialTiltDegrees > 180)) {
    errors.push(`axialTiltDegrees must be in [0,180] range (got ${data.axialTiltDegrees})`);
  }
  if (data.menuIcon !== undefined && (typeof data.menuIcon !== 'string' || data.menuIcon.length === 0)) {
    errors.push('menuIcon must be a non-empty string when present');
  }
  if (data.rings) {
    const { innerRadiusScale, outerRadiusScale, color, opacity } = data.rings;
    if (!isNonNegative(innerRadiusScale) || outerRadiusScale <= innerRadiusScale) {
      errors.push('rings must have positive, increasing radius scales');
    }
    if (!isValidHexColor(color)) errors.push(`rings.color must be valid hex color (got ${color})`);
    if (!isValidNormalized(opacity)) errors.push(`rings.opacity must be in [0,1] range (got ${opacity})`);
  }
  validateUvs(data.waterSpotUvs, 'waterSpotUvs', errors);
  validateUvs(data.greenSpotUvs, 'greenSpotUvs', errors);
  if (data.lavaSpotUvs) {
    if (planetId !== 'mars') errors.push(`lavaSpotUvs should only be present on Mars (found on ${planetId})`);
    validateUvs(data.lavaSpotUvs, 'lavaSpotUvs', errors);
  }
  if (data.lavaHueData) {
    if (planetId !== 'mars') errors.push(`lavaHueData should only be present on Mars (found on ${planetId})`);
    const { hotHue, cooledHue } = data.lavaHueData;
    if (typeof hotHue !== 'number' || hotHue < 0 || hotHue > 360) {
      errors.push(`lavaHueData.hotHue must be in [0,360] range (got ${hotHue})`);
    }
    if (typeof cooledHue !== 'number' || cooledHue < 0 || cooledHue > 360) {
      errors.push(`lavaHueData.cooledHue must be in [0,360] range (got ${cooledHue})`);
    }
  }
  if (data.atmosphereGlow) {
    if (typeof data.atmosphereGlow.enabled !== 'boolean') {
      errors.push(`atmosphereGlow.enabled must be boolean (got ${data.atmosphereGlow.enabled})`);
    }
    if (data.atmosphereGlow.color !== undefined && !isValidHexColor(data.atmosphereGlow.color)) {
      errors.push(`atmosphereGlow.color must be valid hex color (got ${data.atmosphereGlow.color})`);
    }
    if (data.atmosphereGlow.intensity !== undefined && !isNonNegative(data.atmosphereGlow.intensity)) {
      errors.push(`atmosphereGlow.intensity must be non-negative (got ${data.atmosphereGlow.intensity})`);
    }
  }
  return { valid: errors.length === 0, errors };
}

function validateUvs(uvs: [number, number][], name: string, errors: string[]): void {
  if (!Array.isArray(uvs)) { errors.push(`${name} must be an array`); return; }
  uvs.forEach((uv, index) => {
    if (!isValidUvCoordinate(uv)) errors.push(`${name}[${index}] has invalid UV coordinates: [${uv}]`);
  });
}
