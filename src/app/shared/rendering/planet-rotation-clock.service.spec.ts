import { describe, expect, it } from 'vitest';
import { PlanetRotationClockService } from './planet-rotation-clock.service';

describe('PlanetRotationClockService', () => {
  it('shares one elapsed value across callers in the same animation frame', () => {
    const clock = new PlanetRotationClockService();
    expect(clock.sample(100, false, 1)).toBe(0);
    expect(clock.sample(116, false, 1)).toBe(16);
    expect(clock.sample(116, false, 1)).toBe(16);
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
});
