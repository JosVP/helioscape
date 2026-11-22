import type { PlanetData, PlanetState } from '@app/core/models';
import { updateOrreryAtmosphereColor } from '@app/features/orrery/orrery-atmosphere-color';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import planetsJson from '../../../../public/data/planets.json';
import { getPlanetAtmospherePressureGain } from './planet-atmosphere-pressure';
import { PLANET_SUNLIT_GLOW } from './planet-sunlit-glow.config';
import { updatePlanetSunlitGlow } from './planet-sunlit-glow';
import type { PlanetSunlitGlowUniforms } from './planet-surface.types';

describe('independent sunlit atmosphere glow', () => {
  it.each(['earth', 'venus', 'mars'])('enables a coloured glow for %s without modifying authored state', (id) => {
    const planet = getPlanet(id);
    const before = JSON.stringify(planet);
    const uniforms = makeUniforms();
    updatePlanetSunlitGlow(uniforms, planet, undefined);

    expect(uniforms.uSunlitGlowOpacity.value).toBeGreaterThan(0);
    expect(uniforms.uSunlitGlowWidth.value).toBe(PLANET_SUNLIT_GLOW.width);
    const expected = new THREE.Color(planet.initialState.atmosphereColor)
      .lerp(new THREE.Color('#ffffff'), PLANET_SUNLIT_GLOW.colorWhitening);
    expect(uniforms.uSunlitGlowColor.value.equals(expected)).toBe(true);
    expect(JSON.stringify(planet)).toBe(before);
  });

  it('lets intensity scale linearly or turn off without changing the existing halo colour', () => {
    const planet = getPlanet('earth');
    const uniforms = makeUniforms();
    const haloBefore = new THREE.Color();
    updateOrreryAtmosphereColor(haloBefore, planet);
    updatePlanetSunlitGlow(uniforms, planet, undefined, { ...PLANET_SUNLIT_GLOW, intensity: 0.2 });
    const lower = uniforms.uSunlitGlowOpacity.value;
    updatePlanetSunlitGlow(uniforms, planet, undefined, { ...PLANET_SUNLIT_GLOW, intensity: 0.4 });
    expect(uniforms.uSunlitGlowOpacity.value).toBeCloseTo(lower * 2);
    updatePlanetSunlitGlow(uniforms, planet, undefined, { ...PLANET_SUNLIT_GLOW, intensity: 0 });
    expect(uniforms.uSunlitGlowOpacity.value).toBe(0);
    const haloAfter = new THREE.Color();
    updateOrreryAtmosphereColor(haloAfter, planet);
    expect(haloAfter.equals(haloBefore)).toBe(true);
  });

  it('keeps Mercury and any zero-pressure atmosphere glow-free, even at high intensity', () => {
    const uniforms = makeUniforms();
    updatePlanetSunlitGlow(uniforms, getPlanet('mercury'), undefined,
      { ...PLANET_SUNLIT_GLOW, intensity: 5 });
    expect(uniforms.uSunlitGlowOpacity.value).toBe(0);
    const earth = getPlanet('earth');
    updatePlanetSunlitGlow(uniforms, earth, makeState(earth, 0),
      { ...PLANET_SUNLIT_GLOW, intensity: 5 });
    expect(uniforms.uSunlitGlowOpacity.value).toBe(0);
  });

  it('uses the same thin-atmosphere pressure floor as the existing halo', () => {
    const mars = getPlanet('mars');
    const uniforms = makeUniforms();
    updatePlanetSunlitGlow(uniforms, mars, undefined);
    const initial = uniforms.uSunlitGlowOpacity.value;
    expect(initial).toBeCloseTo(PLANET_SUNLIT_GLOW.intensity * 0.5 * getPlanetAtmospherePressureGain(0.1));
    updatePlanetSunlitGlow(uniforms, mars, makeState(mars, 1));
    expect(uniforms.uSunlitGlowOpacity.value).toBeGreaterThan(initial);
    expect(getPlanetAtmospherePressureGain(0.006)).toBe(getPlanetAtmospherePressureGain(0.1));
    expect(getPlanetAtmospherePressureGain(-1)).toBe(0);
    expect(getPlanetAtmospherePressureGain(100)).toBe(1);
  });

  it('updates live atmosphere colour and pressure without replacing the colour object', () => {
    const planet = getPlanet('earth');
    const uniforms = makeUniforms();
    const color = uniforms.uSunlitGlowColor.value;
    const state = makeState(planet, 0.5);
    state.visualParams.atmosphereColor = '#44ff88';
    const before = JSON.stringify(state);
    updatePlanetSunlitGlow(uniforms, planet, state, { ...PLANET_SUNLIT_GLOW, colorWhitening: 0 });
    expect(uniforms.uSunlitGlowColor.value).toBe(color);
    expect(color.getHexString()).toBe('44ff88');
    expect(JSON.stringify(state)).toBe(before);
    state.atmospherePressure = 0;
    updatePlanetSunlitGlow(uniforms, planet, state);
    expect(uniforms.uSunlitGlowOpacity.value).toBe(0);
  });

  it('bounds width and whitening while allowing intensity above one for artistic tuning', () => {
    const planet = getPlanet('earth');
    const uniforms = makeUniforms();
    updatePlanetSunlitGlow(uniforms, planet, undefined,
      { intensity: 2, width: 0, colorWhitening: 2 });
    expect(uniforms.uSunlitGlowOpacity.value).toBeGreaterThan(1);
    expect(uniforms.uSunlitGlowWidth.value).toBe(0.001);
    expect(uniforms.uSunlitGlowColor.value.getHexString()).toBe('ffffff');
    updatePlanetSunlitGlow(uniforms, planet, undefined,
      { intensity: -1, width: 2, colorWhitening: -1 });
    expect(uniforms.uSunlitGlowOpacity.value).toBe(0);
    expect(uniforms.uSunlitGlowWidth.value).toBe(1);
    expect(uniforms.uSunlitGlowColor.value.getHexString()).toBe('4488ff');
  });
});

function makeUniforms(): PlanetSunlitGlowUniforms {
  return {
    uSunlitGlowOpacity: { value: 0 },
    uSunlitGlowWidth: { value: 0 },
    uSunlitGlowColor: { value: new THREE.Color() },
  };
}

function getPlanet(id: string): PlanetData {
  const planet = (planetsJson as unknown as PlanetData[]).find((entry) => entry.id === id);
  if (!planet) throw new Error(`Missing ${id}`);
  return planet;
}

function makeState(planet: PlanetData, pressure: number): PlanetState {
  return {
    id: planet.id, atmospherePressure: pressure, temperatureCelsius: 20,
    terraformingPhase: 0, terraformingProgress: 0, terraformingChoices: {},
    lockedOutChoices: [], population: 0, hasBiodome: false,
    terraformStartYear: 2050, terraformEndYear: 2150,
    visualParams: {
      waterGrowthRadius: 0, waterOpacity: 0, greenGrowthRadius: 0, greenOpacity: 0,
      lavaOpacity: 0, lavaHueShift: 0, cloudOpacity: 0, atmosphereDensity: 1,
      atmosphereColor: planet.initialState.atmosphereColor, cloudRotationSpeed: 0,
      axisSpinSpeed: 1, axisRotationDirection: 'prograde', cityLightsIntensity: 0,
    },
  };
}