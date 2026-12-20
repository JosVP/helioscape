import type { GeographicPosition } from './colonization-geometry.model';
import type { PocVenusVisuals } from './colonization-poc-venus-visual.model';

export function parsePocVenusVisuals(value: unknown): PocVenusVisuals {
  if (!isRecord(value) || !Array.isArray(value['terminatorRoute'])) {
    throw new TypeError('Invalid provisional Venus visual data');
  }
  const terminatorRoute = value['terminatorRoute'].map(parsePosition);
  if (terminatorRoute.length < 4 || terminatorRoute[0]?.[0] !== -180 ||
      terminatorRoute.at(-1)?.[0] !== 180 ||
      terminatorRoute[0]?.[1] !== terminatorRoute.at(-1)?.[1] ||
      terminatorRoute.some((point, index) => index > 0 &&
        point[0] <= (terminatorRoute[index - 1]?.[0] ?? 180))) {
    throw new Error('Provisional Terminator route must run west to east around the globe');
  }
  return { terminatorRoute };
}

function parsePosition(value: unknown): GeographicPosition {
  if (!Array.isArray(value) || value.length !== 2 ||
      typeof value[0] !== 'number' || typeof value[1] !== 'number' ||
      !Number.isFinite(value[0]) || !Number.isFinite(value[1]) ||
      value[0] < -180 || value[0] > 180 || value[1] < -90 || value[1] > 90) {
    throw new RangeError('Invalid provisional Venus visual position');
  }
  return [value[0], value[1]];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
