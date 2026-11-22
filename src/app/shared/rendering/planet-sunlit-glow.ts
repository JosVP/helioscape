import type { PlanetData, PlanetState } from '@app/core/models';
import { updateOrreryAtmosphereColor } from '@app/features/orrery/orrery-atmosphere-color';
import { getPlanetAtmospherePressureGain } from './planet-atmosphere-pressure';
import { PLANET_SUNLIT_GLOW, type PlanetSunlitGlowConfig } from './planet-sunlit-glow.config';
import type { PlanetSunlitGlowUniforms } from './planet-surface.types';

/** Updates existing uniforms only; no extra mesh, texture, state, or per-frame allocation. */
export function updatePlanetSunlitGlow(
  uniforms: PlanetSunlitGlowUniforms,
  planet: PlanetData,
  state: PlanetState | undefined,
  options: PlanetSunlitGlowConfig = PLANET_SUNLIT_GLOW,
): void {
  const pressure = state?.atmospherePressure ?? planet.initialState.atmospherePressure;
  const authoredGlow = planet.visual.atmosphereGlow;
  const staticGain = authoredGlow?.enabled === false ? 0
    : Math.max(0, Math.min(1, authoredGlow?.intensity ?? 1));
  uniforms.uSunlitGlowOpacity.value = Math.max(0, options.intensity) * staticGain *
    getPlanetAtmospherePressureGain(pressure);
  uniforms.uSunlitGlowWidth.value = Math.max(0.001, Math.min(1, options.width));
  updateOrreryAtmosphereColor(
    uniforms.uSunlitGlowColor.value, planet, state?.visualParams, options.colorWhitening,
  );
}