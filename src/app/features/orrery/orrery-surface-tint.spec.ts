import type { PlanetVisualParams } from '@app/core/models';
import { resolvePlanetSurfaceTint } from './orrery-surface-tint';

const PHASE_COLOR = '#9edcff';
const VISUAL_PARAMS = { atmosphereColor: PHASE_COLOR } as PlanetVisualParams;

describe('resolvePlanetSurfaceTint', () => {
  it('uses the live atmosphere color for a terraforming planet', () => {
    expect(resolvePlanetSurfaceTint(true, VISUAL_PARAMS)).toBe(PHASE_COLOR);
  });

  it('waits for live visual state before tinting a terraforming planet', () => {
    expect(resolvePlanetSurfaceTint(true, undefined)).toBeNull();
  });

  it('leaves planets without terraforming state untinted', () => {
    expect(resolvePlanetSurfaceTint(false, VISUAL_PARAMS)).toBeNull();
  });
});
