import type { AsteroidWaterConfig, NumericRange } from '@app/core/models';

export function availableControlledWaterCaps(
  config: AsteroidWaterConfig, currentCoverage: number,
): Readonly<NumericRange> | null {
  const { min, max } = config.controlledCoverageCap;
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)
    || min < 0 || max > 100 || min > max) {
    throw new RangeError('Invalid controlled water cap');
  }
  if (!Number.isFinite(currentCoverage) || currentCoverage < 0 || currentCoverage > 100) return null;
  const first = Math.max(min, Math.floor(currentCoverage) + 1);
  return first <= max ? { min: first, max } : null;
}

export function rollControlledWaterCap(config: AsteroidWaterConfig, currentCoverage: number): number {
  const range = availableControlledWaterCaps(config, currentCoverage);
  if (!range) throw new RangeError('No controlled water cap exceeds current ocean coverage');
  return range.min + Math.floor(Math.random() * (range.max - range.min + 1));
}
