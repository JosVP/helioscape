import { describe, expect, it } from 'vitest';
import { OrreryColonizationLighting } from './orrery-colonization-lighting';

describe('colonization shadow fade', () => {
  it('fades only the focused planet over 500 ms and restores it on exit', () => {
    const mars = { uniforms: { uColonizationLightingMix: { value: 0 } } };
    const venus = { uniforms: { uColonizationLightingMix: { value: 0 } } };
    const materials = new Map([['mars', mars], ['venus', venus]]);
    const lighting = new OrreryColonizationLighting();
    lighting.update(materials, 'mars', 'mars', 0);
    expect(mars.uniforms.uColonizationLightingMix.value).toBe(0);
    lighting.update(materials, 'mars', 'mars', 250);
    expect(mars.uniforms.uColonizationLightingMix.value).toBeGreaterThan(0);
    expect(mars.uniforms.uColonizationLightingMix.value).toBeLessThan(1);
    expect(venus.uniforms.uColonizationLightingMix.value).toBe(0);
    lighting.update(materials, 'mars', 'mars', 500);
    expect(mars.uniforms.uColonizationLightingMix.value).toBe(1);
    lighting.update(materials, null, 'mars', 501);
    lighting.update(materials, null, 'mars', 1001);
    expect(mars.uniforms.uColonizationLightingMix.value).toBe(0);
  });

  it('reverses an interrupted fade and transfers to a newly selected planet', () => {
    const mars = { uniforms: { uColonizationLightingMix: { value: 0 } } };
    const venus = { uniforms: { uColonizationLightingMix: { value: 0 } } };
    const materials = new Map([['mars', mars], ['venus', venus]]);
    const lighting = new OrreryColonizationLighting();
    lighting.update(materials, 'mars', 'mars', 0);
    lighting.update(materials, 'mars', 'mars', 250);
    const halfway = mars.uniforms.uColonizationLightingMix.value;
    lighting.update(materials, 'venus', 'venus', 250);
    expect(mars.uniforms.uColonizationLightingMix.value).toBeCloseTo(halfway);
    lighting.update(materials, 'venus', 'venus', 750);
    expect(mars.uniforms.uColonizationLightingMix.value).toBe(0);
    expect(venus.uniforms.uColonizationLightingMix.value).toBe(1);
    lighting.update(materials, 'venus', null, 751);
    lighting.update(materials, 'venus', null, 1251);
    expect(venus.uniforms.uColonizationLightingMix.value).toBe(0);
  });
});
