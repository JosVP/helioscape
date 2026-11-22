import type { PlanetData, PlanetState } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  getCloudTextureOffset,
  resolvePlanetLayerOpacities,
  updatePlanetSurfaceMaterial,
} from './planet-surface-material';
import type { PlanetSurfaceMaterial } from './planet-surface.types';

const VENUS = makePlanet('venus');
const EARTH = makePlanet('earth');
const STATE = makeState();

describe('planet surface state', () => {
  it('moves cloud UVs at their authored per-frame speed', () => {
    const offsetAfterOneSecond = getCloudTextureOffset(1000, 0.02);

    expect(offsetAfterOneSecond).toBeCloseTo(-(0.02 * 60) / (Math.PI * 2));
  });

  it('keeps native clouds visible before terraforming starts', () => {
    const opacities = resolvePlanetLayerOpacities(VENUS, STATE, false);

    expect(opacities).toEqual({ water: 0, green: 0, lava: 0, cloud: 0.8, cityLights: 0 });
  });

  it('keeps cloudless planets cloudless before terraforming starts', () => {
    const mars = makePlanet('mars');
    const marsState = {
      ...STATE,
      id: 'mars' as const,
      visualParams: { ...STATE.visualParams, cloudOpacity: 0 },
    };

    expect(resolvePlanetLayerOpacities(mars, marsState, false).cloud).toBe(0);
  });

  it('rejects stale green and city-light values without life or population', () => {
    const opacities = resolvePlanetLayerOpacities(VENUS, STATE, true);

    expect(opacities.green).toBe(0);
    expect(opacities.cityLights).toBe(0);
    expect(opacities.cloud).toBe(0.8);
  });

  it('shows green once vegetation exists in an active terraforming state', () => {
    const livingState = { ...STATE, vegetationCoveragePercent: 12 };

    expect(resolvePlanetLayerOpacities(VENUS, livingState, true).green).toBe(0.7);
  });

  it('keeps Earth baseline layers visible without terraforming state', () => {
    const earthState = { ...STATE, id: 'earth' as const, vegetationCoveragePercent: 60 };
    const opacities = resolvePlanetLayerOpacities(EARTH, earthState, false);

    expect(opacities.water).toBe(0.9);
    expect(opacities.green).toBe(0.7);
    expect(opacities.cloud).toBe(0.8);
  });

  it('uses the default atmosphere color for an opted-in unchanged surface', () => {
    const material = makeSurfaceMaterial();

    updatePlanetSurfaceMaterial(material, VENUS, undefined, false, 0);

    expect(`#${material.uniforms.uTintColor.value.getHexString()}`).toBe('#ffcc44');
    expect(material.uniforms.uSunlitGlowOpacity.value).toBeGreaterThan(0);
  });

  it('keeps unchanged surfaces without the opt-in untinted', () => {
    const material = makeSurfaceMaterial();

    updatePlanetSurfaceMaterial(material, EARTH, undefined, false, 0);

    expect(`#${material.uniforms.uTintColor.value.getHexString()}`).toBe('#ffffff');
    expect(material.uniforms.uSunlitGlowOpacity.value).toBeGreaterThan(0);
  });
});

function makePlanet(id: 'earth' | 'mars' | 'venus'): PlanetData {
  return {
    id,
    displayName: id,
    unlock: { type: 'start_unlocked' },
    initialState: {
      atmospherePressure: 1,
      temperatureCelsius: 20,
      waterCoveragePercent: id === 'earth' ? 70 : 0,
      terraformingPhase: 0,
      axisSpinSpeed: 1,
      axisRotationDirection: 'prograde',
      cloudOpacity: id === 'mars' ? 0 : 1,
      cloudRotationSpeed: 0.02,
      atmosphereColor: id === 'venus' ? '#ffcc44' : '#4488ff',
      atmosphereDensity: 1,
    },
    visual: {
      baseColor: '#ffffff',
      layerTextures: {},
      tintSurfaceWithAtmosphere: id === 'venus',
      waterSpotUvs: [],
      greenSpotUvs: [],
    },
    phases: [],
  };
}

function makeState(): PlanetState {
  return {
    id: 'venus',
    atmospherePressure: 1,
    temperatureCelsius: 20,
    terraformingPhase: 0,
    terraformingProgress: 0,
    terraformingChoices: {},
    lockedOutChoices: [],
    population: 0,
    waterCoveragePercent: 20,
    vegetationCoveragePercent: 0,
    hasBiodome: false,
    visualParams: {
      waterGrowthRadius: 0.2,
      waterOpacity: 0.9,
      greenGrowthRadius: 0,
      greenOpacity: 0.7,
      lavaOpacity: 0.4,
      lavaHueShift: 0,
      cloudOpacity: 0.8,
      atmosphereDensity: 1,
      atmosphereColor: '#ffffff',
      cloudRotationSpeed: 0.02,
      axisSpinSpeed: 1,
      axisRotationDirection: 'prograde',
      cityLightsIntensity: 1,
    },
    terraformStartYear: 2100,
    terraformEndYear: 2200,
  };
}

function makeSurfaceMaterial(): PlanetSurfaceMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color() },
      uTintColor: { value: new THREE.Color() },
      uWaterOpacity: { value: 0 },
      uGreenOpacity: { value: 0 },
      uLavaOpacity: { value: 0 },
      uCloudOpacity: { value: 0 },
      uCityLightsIntensity: { value: 0 },
      uCloudOffset: { value: 0 },
      uSunlitGlowOpacity: { value: 0 },
      uSunlitGlowWidth: { value: 0.12 },
      uSunlitGlowColor: { value: new THREE.Color() },
    },
  }) as PlanetSurfaceMaterial;
}
