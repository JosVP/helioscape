import type { PlanetId } from '@app/core/models';

export const PLANET_NAVIGATION_ORDER = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
] as const satisfies readonly PlanetId[];

export function getPlanetNavigationDirection(fromId: string, toId: string): -1 | 1 {
  const fromIndex = PLANET_NAVIGATION_ORDER.findIndex((id) => id === fromId);
  const toIndex = PLANET_NAVIGATION_ORDER.findIndex((id) => id === toId);
  return fromIndex >= 0 && toIndex >= 0 && toIndex < fromIndex ? -1 : 1;
}
