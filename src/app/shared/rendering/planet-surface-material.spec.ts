import type { PlanetData, PlanetState } from '@app/core/models';
import { describe, expect, it } from 'vitest';
import {
  getCloudTextureOffset,
  resolvePlanetLayerOpacities,
} from './planet-surface-material';

const VENUS = makePlanet('venus');
const EARTH = makePlanet('earth');
const STATE = makeState();

describe('planet surface state', () => {
  it('moves cloud UVs at their authored per-frame speed', () => {
    const offsetAfterOneSecond = getCloudTextureOffset(1000, 0.02);

    expect(offsetAfterOneSecond).toBeCloseTo(-(0.02 * 60) / (Math.PI * 2));
  });

  it('hides non-Earth layers before terraforming starts', () => {
    const opacities = resolvePlanetLayerOpacities(VENUS, STATE, false);

    expect(opacities).toEqual({ water: 0, green: 0, lava: 0, cloud: 0, cityLights: 0 });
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
});

function makePlanet(id: 'earth' | 'venus'): PlanetData {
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
      cloudRotationSpeed: 0.02,
      atmosphereColor: '#ffffff',
      atmosphereDensity: 1,
    },
    visual: { baseColor: '#ffffff', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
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
