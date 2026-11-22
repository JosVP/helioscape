import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import * as THREE from 'three';

// Modest white light in a narrow coloured rim, not a pale veil across the surface.
const SCATTERED_LIGHT_WHITE_FRACTION = 0.25;
const WHITE_LIGHT = new THREE.Color('#ffffff');

export function updateOrreryAtmosphereColor(
  target: THREE.Color,
  planet: PlanetData,
  visualParams?: PlanetVisualParams,
  whiteFraction = SCATTERED_LIGHT_WHITE_FRACTION,
): void {
  const authoredColor = planet.visual.atmosphereGlow?.color;
  const atmosphereColor = visualParams?.atmosphereColor ?? planet.initialState.atmosphereColor;
  const color = authoredColor && authoredColor !== '#000000'
    ? authoredColor
    : atmosphereColor !== '#000000' ? atmosphereColor : planet.visual.baseColor;
  // THREE.Color lerps in linear light, preserving a soft coloured fringe rather than neon RGB.
  target.set(color).lerp(WHITE_LIGHT, Math.max(0, Math.min(1, whiteFraction)));
}