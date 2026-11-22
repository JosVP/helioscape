import type { PlanetId } from './planet.model';

export interface ValidationResult { valid: boolean; errors: string[]; }
export const VALID_ROTATION_DIRECTIONS = ['prograde', 'retrograde'] as const;
const VALID_PLANET_IDS: readonly PlanetId[] = [
  'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
];

export function isPlanetId(value: unknown): value is PlanetId {
  return typeof value === 'string' && VALID_PLANET_IDS.includes(value as PlanetId);
}
export function isValidHexColor(value: string): boolean { return /^#[0-9a-f]{6}$/i.test(value); }
export function isValidNormalized(value: number): boolean {
  return typeof value === 'number' && !Number.isNaN(value) && value >= 0 && value <= 1;
}
export function isNonNegative(value: number): boolean {
  return typeof value === 'number' && !Number.isNaN(value) && value >= 0;
}
export function isValidUvCoordinate(uv: [number, number]): boolean {
  return Array.isArray(uv) && uv.length === 2 && typeof uv[0] === 'number'
    && typeof uv[1] === 'number' && uv[0] >= 0 && uv[0] <= 1 && uv[1] >= 0 && uv[1] <= 1;
}
export function validateProgress(progress: number): ValidationResult {
  const errors: string[] = [];
  if (typeof progress !== 'number') errors.push('Progress must be a number');
  else if (Number.isNaN(progress)) errors.push('Progress cannot be NaN');
  else if (progress < 0) errors.push(`Progress cannot be negative (got ${progress})`);
  else if (progress > 1) errors.push(`Progress cannot exceed 1.0 (got ${progress})`);
  return { valid: errors.length === 0, errors };
}
export function validateYearRange(start: number, end: number): ValidationResult {
  const errors: string[] = [];
  if (typeof start !== 'number' || Number.isNaN(start)) errors.push('startYear must be a valid number');
  if (typeof end !== 'number' || Number.isNaN(end)) errors.push('endYear must be a valid number');
  if (errors.length === 0 && start > end) errors.push(`startYear (${start}) cannot be after endYear (${end})`);
  return { valid: errors.length === 0, errors };
}
