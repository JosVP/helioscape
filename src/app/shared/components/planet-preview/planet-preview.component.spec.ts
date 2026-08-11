import type { PlanetData, PlanetState } from '@app/core/models';
import { PLANET_AXIS_SPIN_SPEED_FACTOR } from '@app/features/orrery/orrery-scene.config';
import { describe, expect, it } from 'vitest';
import { getMenuPlanetRotationRadians } from './planet-preview.component';

describe('planet preview rotation', () => {
  it('uses the previewed planet spin speed', () => {
    const mars = {
      initialState: { axisSpinSpeed: 0.97 },
    } as PlanetData;
    const marsState = {
      visualParams: { axisSpinSpeed: 0.8 },
    } as PlanetState;

    expect(getMenuPlanetRotationRadians(1000, mars, marsState))
      .toBeCloseTo(0.8 * PLANET_AXIS_SPIN_SPEED_FACTOR * 60);
  });
});
