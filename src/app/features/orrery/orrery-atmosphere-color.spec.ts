import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import planetsJson from '../../../../public/data/planets.json';
import { updateOrreryAtmosphereColor } from './orrery-atmosphere-color';
import { makePlanetData } from './orrery-scene.spec-helpers';

describe('atmosphere rim light colour', () => {
  it.each(['earth', 'venus', 'mars'])('softens %s atmospheric hue without changing authored state', (id) => {
    const planet = (planetsJson as unknown as PlanetData[]).find((entry) => entry.id === id);
    if (!planet) throw new Error(`Missing ${id}`);
    const original = JSON.stringify(planet);
    const target = new THREE.Color();
    const source = new THREE.Color(planet.initialState.atmosphereColor);

    updateOrreryAtmosphereColor(target, planet);

    const sourceChroma = Math.max(source.r, source.g, source.b) - Math.min(source.r, source.g, source.b);
    const targetChroma = Math.max(target.r, target.g, target.b) - Math.min(target.r, target.g, target.b);
    expect(targetChroma).toBeCloseTo(sourceChroma * 0.75);
    expect(Math.min(target.r, target.g, target.b)).toBeGreaterThanOrEqual(0.25);
    expect(Math.max(target.r, target.g, target.b)).toBeLessThanOrEqual(1);
    expect(JSON.stringify(planet)).toBe(original);
  });

  it('retains a blue fringe for Earth and warm fringes for Venus and Mars', () => {
    const colorFor = (id: string): THREE.Color => {
      const planet = (planetsJson as unknown as PlanetData[]).find((entry) => entry.id === id);
      if (!planet) throw new Error(`Missing ${id}`);
      const color = new THREE.Color();
      updateOrreryAtmosphereColor(color, planet);
      return color;
    };
    const earth = colorFor('earth');
    const venus = colorFor('venus');
    const mars = colorFor('mars');
    expect(earth.b).toBeGreaterThan(earth.r);
    expect(venus.r).toBeGreaterThan(venus.b);
    expect(mars.r).toBeGreaterThan(mars.b);
  });

  it('uses live atmosphere changes unless an explicit glow colour overrides them', () => {
    const planet = makePlanetData();
    const visual: PlanetVisualParams = {
      waterGrowthRadius: 0, waterOpacity: 0, greenGrowthRadius: 0, greenOpacity: 0,
      lavaOpacity: 0, lavaHueShift: 0, cloudOpacity: 0, atmosphereDensity: 1,
      atmosphereColor: '#44ff88', cloudRotationSpeed: 0, axisSpinSpeed: 1,
      axisRotationDirection: 'prograde', cityLightsIntensity: 0,
    };
    const target = new THREE.Color();
    updateOrreryAtmosphereColor(target, planet, visual);
    expect(target.g).toBeGreaterThan(target.b);
    planet.visual.atmosphereGlow = { enabled: true, color: '#4488ff', intensity: 1 };
    updateOrreryAtmosphereColor(target, planet, visual);
    expect(target.b).toBeGreaterThan(target.g);
    expect(visual.atmosphereColor).toBe('#44ff88');
  });
});