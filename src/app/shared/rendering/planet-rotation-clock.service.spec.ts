import { describe, expect, it } from 'vitest';
import {
  ORBIT_SPEED_FACTOR,
  PLANET_AXIS_SPIN_SPEED_FACTOR,
  PLANET_ORBITS,
} from '@app/features/orrery/orrery-scene.config';
import { PlanetRotationClockService } from './planet-rotation-clock.service';

const PLANET_SPIN_SPEEDS: Readonly<Record<string, number>> = {
  mercury: 0.017,
  venus: 0.004,
  earth: 1,
  mars: 0.97,
  jupiter: 2.42,
  saturn: 2.25,
  uranus: 1.39,
  neptune: 1.49,
  pluto: 0.157,
};

describe('PlanetRotationClockService', () => {
  it('shares one elapsed value across callers in the same animation frame', () => {
    const clock = new PlanetRotationClockService();
    expect(clock.sample(100, false, 1)).toBe(0);
    expect(clock.sample(116, false, 1)).toBe(16);
    expect(clock.sample(116, false, 1)).toBe(16);
  });

  it('ignores an older timestamp from another renderer', () => {
    const clock = new PlanetRotationClockService();
    clock.sample(100, false, 1);
    expect(clock.sample(116, false, 1)).toBe(16);
    expect(clock.sample(110, false, 1)).toBe(16);
    expect(clock.sample(132, false, 1)).toBe(32);
  });

  it('freezes while paused and follows game speed after resume', () => {
    const clock = new PlanetRotationClockService();
    clock.sample(100, false, 1);
    expect(clock.sample(116, true, 1)).toBe(0);
    expect(clock.sample(132, false, 4)).toBe(64);
  });

  it('caps long inactive gaps to prevent a visible rotation jump', () => {
    const clock = new PlanetRotationClockService();
    clock.sample(0, false, 1);
    expect(clock.sample(10_000, false, 1)).toBe(100);
  });

  it('keeps rotation continuous when a terraforming tick changes speed', () => {
    const clock = new PlanetRotationClockService();
    const beforeChange = clock.samplePlanetRotationRadians('venus', 10_000, 0.008);
    const atChange = clock.samplePlanetRotationRadians('venus', 10_000, 0.006);
    const afterChange = clock.samplePlanetRotationRadians('venus', 10_016, 0.006);

    expect(atChange).toBe(beforeChange);
    expect(afterChange).toBeGreaterThan(atChange);
  });

  it('keeps every planet surface moving relative to its sun-facing longitude', () => {
    for (const [planetId, spinSpeed] of Object.entries(PLANET_SPIN_SPEEDS)) {
      const orbit = PLANET_ORBITS[planetId];
      expect(orbit, `${planetId} orbit config`).toBeDefined();
      if (!orbit) continue;

      const axialRate = spinSpeed * PLANET_AXIS_SPIN_SPEED_FACTOR;
      const orbitalRate = ORBIT_SPEED_FACTOR / orbit.orbitalPeriod;
      expect(Math.abs(axialRate - orbitalRate), `${planetId} relative rotation`)
        .toBeGreaterThan(0.00001);
    }
  });

  it('keeps cloud motion continuous when a terraforming tick changes speed', () => {
    const clock = new PlanetRotationClockService();
    const beforeChange = clock.sampleCloudTextureOffset('venus', 10_000, 0.008);
    const atChange = clock.sampleCloudTextureOffset('venus', 10_000, 0.006);
    const afterChange = clock.sampleCloudTextureOffset('venus', 10_016, 0.006);

    expect(atChange).toBe(beforeChange);
    expect(afterChange).toBeLessThan(atChange);
  });
});
