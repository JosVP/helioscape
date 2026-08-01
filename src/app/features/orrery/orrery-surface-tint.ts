import { clamp, lerpColor } from '@app/shared/utils/math.utils';

const ICE_TINT = '#9edcff';
const BASE_TINTS: Readonly<Record<string, string>> = {
  venus: '#e0b84f',
  mars: '#c85e43',
};

/** Returns texture overlay tint. Ice blends from 0 °C to full strength at -40 °C. */
export function resolvePlanetSurfaceTint(planetId: string, temperatureCelsius: number): string {
  const baseTint = BASE_TINTS[planetId] ?? '#ffffff';
  const iceFraction = clamp(-temperatureCelsius / 40, 0, 1);
  return lerpColor(baseTint, ICE_TINT, iceFraction);
}
