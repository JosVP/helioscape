import { describe, expect, it } from 'vitest';
import { PLANET_SURFACE_FRAGMENT_SHADER } from './planet-surface-shaders';

describe('planet surface fragment shader', () => {
  it('applies atmosphere tint before compositing independent texture layers', () => {
    const tintIndex = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('surface.rgb *= uTintColor;');
    const waterLayerIndex = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (uHasWaterTexture)');

    expect(tintIndex).toBeGreaterThan(-1);
    expect(tintIndex).toBeLessThan(waterLayerIndex);
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('vec3 surfaceColor = surface.rgb;');
  });
});
