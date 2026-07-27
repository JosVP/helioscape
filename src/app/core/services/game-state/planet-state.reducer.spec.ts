import { describe, expect, it } from 'vitest';
import type { PlanetState } from '@app/core/models';
import { updateEnvironment } from './planet-state.reducer';

const VENUS: PlanetState = {
  id: 'venus',
  atmospherePressure: 97,
  temperatureCelsius: 525,
  terraformingPhase: 1,
  terraformingProgress: 0,
  terraformingChoices: {},
  lockedOutChoices: [],
  population: 0,
  waterCoveragePercent: 40,
  oxygenPercent: 0,
  carbonDioxidePercent: 96.5,
  nitrogenPercent: 3.5,
  windSpeedKmh: 360,
  solarDayEarthDays: 4,
  vegetationCoveragePercent: 0,
  hasBiodome: false,
  visualParams: {
    waterGrowthRadius: 0.4,
    waterOpacity: 1,
    greenGrowthRadius: 0,
    greenOpacity: 0,
    lavaOpacity: 0,
    lavaHueShift: 0,
    cloudOpacity: 1,
    atmosphereDensity: 1,
    atmosphereColor: '#ffcc44',
    cloudRotationSpeed: 0.02,
    axisSpinSpeed: 0.25,
    axisRotationDirection: 'prograde',
    cityLightsIntensity: 0,
  },
  terraformStartYear: 0,
  terraformEndYear: 0,
};

describe('planet-state reducer environment updates', () => {
  it('does not couple cooling to water, pressure, wind, or solar day', () => {
    const result = updateEnvironment({ venus: VENUS }, 'venus', {
      temperatureCelsius: 300,
    })['venus'];

    expect(result.temperatureCelsius).toBe(300);
    expect(result.waterCoveragePercent).toBe(40);
    expect(result.atmospherePressure).toBe(97);
    expect(result.windSpeedKmh).toBe(360);
    expect(result.solarDayEarthDays).toBe(4);
  });

  it('keeps water and wind separate and updates water visuals atomically', () => {
    const result = updateEnvironment({ venus: VENUS }, 'venus', {
      waterCoveragePercent: 25,
    })['venus'];

    expect(result.waterCoveragePercent).toBe(25);
    expect(result.windSpeedKmh).toBe(360);
    expect(result.visualParams.waterOpacity).toBe(1);
    expect(result.visualParams.waterGrowthRadius).toBe(0.25);
  });

  it('updates vegetation visuals from canonical vegetation coverage', () => {
    const result = updateEnvironment({ venus: VENUS }, 'venus', {
      vegetationCoveragePercent: 20,
    })['venus'];

    expect(result.visualParams.greenOpacity).toBe(1);
    expect(result.visualParams.greenGrowthRadius).toBe(0.2);
  });
});
