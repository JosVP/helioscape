import type { PlanetData, PlanetState } from '@app/core/models';
import { ORBIT_SPEED_FACTOR } from '@app/features/orrery/orrery-scene.config';
import { describe, expect, it } from 'vitest';
import { getMenuPlanetRotationRadians } from './planet-preview.component';

describe('planet preview rotation', () => {
  it('uses Earth spin speed for every menu preview', () => {
    const earth = {
      initialState: { axisSpinSpeed: 1 },
    } as PlanetData;
    const earthState = {
      visualParams: { axisSpinSpeed: 1.25 },
    } as PlanetState;

    expect(getMenuPlanetRotationRadians(1000, earth, earthState))
      .toBeCloseTo(1.25 * ORBIT_SPEED_FACTOR * 60);
  });
});
