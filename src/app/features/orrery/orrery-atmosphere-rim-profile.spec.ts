import { describe, expect, it } from 'vitest';
import { ATMOSPHERE_RIM_PROFILE, sampleAtmosphereRimAlpha } from './orrery-atmosphere-rim-profile';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';

describe('medium-width atmosphere rim profile', () => {
  it('aligns the brightest light exactly with the existing sphere silhouette', () => {
    expect(ATMOSPHERE_RIM_PROFILE.radiusFraction * ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale).toBe(1);
    expect(sampleAtmosphereRimAlpha(1, 1, 1)).toBeCloseTo(1);
    expect(sampleAtmosphereRimAlpha(0.995, 1, 1)).toBeLessThan(1);
    expect(sampleAtmosphereRimAlpha(1.005, 1, 1)).toBeLessThan(1);
  });

  it('does not paint a white fade over the planet face', () => {
    for (const radius of [0, 0.25, 0.5, 0.75, 0.9]) {
      expect(sampleAtmosphereRimAlpha(radius, 1, 1)).toBe(0);
    }
    expect(sampleAtmosphereRimAlpha(0.95, 1, 1)).toBeLessThan(0.002);
    expect(sampleAtmosphereRimAlpha(0.98, 1, 1)).toBeGreaterThan(0.15);
  });

  it('puts most soft halo light outside rather than inside the silhouette', () => {
    const inner = sampleAtmosphereRimAlpha(0.975, 1, 1);
    const outer = sampleAtmosphereRimAlpha(1.025, 1, 1);
    expect(outer).toBeGreaterThan(inner * 3);
    expect(sampleAtmosphereRimAlpha(1.04, 1, 1)).toBeGreaterThan(0.2);
    expect(sampleAtmosphereRimAlpha(1.14, 1, 1)).toBe(0);
  });

  it('is brightest toward the Sun and leaves only a faint night-side edge', () => {
    const day = sampleAtmosphereRimAlpha(1, 1, 1);
    const side = sampleAtmosphereRimAlpha(1, 0, 1);
    const night = sampleAtmosphereRimAlpha(1, -1, 1);
    expect(day).toBeGreaterThan(side);
    expect(side).toBeGreaterThan(night);
    expect(night).toBeCloseTo(day * 0.12);
  });

  it('keeps strength continuous and bounded while thickness changes only rim spread', () => {
    for (const thickness of [0.25, 1, 4, 100]) {
      expect(sampleAtmosphereRimAlpha(1, 1, thickness)).toBeCloseTo(1);
      expect(sampleAtmosphereRimAlpha(0.87, 1, thickness)).toBe(0);
      for (const radius of [0.98, 0.99, 1, 1.01, 1.02, 1.04]) {
        const alpha = sampleAtmosphereRimAlpha(radius, 1, thickness);
        expect(alpha).toBeGreaterThanOrEqual(0);
        expect(alpha).toBeLessThanOrEqual(1);
      }
    }
    expect(sampleAtmosphereRimAlpha(1, 1, 0)).toBe(0);
    expect(sampleAtmosphereRimAlpha(1, 1, -1)).toBe(0);
    expect(sampleAtmosphereRimAlpha(1.02, 1, 4)).toBeGreaterThan(
      sampleAtmosphereRimAlpha(1.02, 1, 1),
    );
    expect(sampleAtmosphereRimAlpha(1 - 0.000001, 1, 1)).toBeCloseTo(1, 6);
    expect(sampleAtmosphereRimAlpha(1 + 0.000001, 1, 1)).toBeCloseTo(1, 6);
  });
});