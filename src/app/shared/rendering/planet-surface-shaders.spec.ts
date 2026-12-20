import { describe, expect, it } from 'vitest';
import { PLANET_SURFACE_FRAGMENT_SHADER, PLANET_SURFACE_VERTEX_SHADER } from './planet-surface-shaders';
import { DEFAULT_PLANET_SURFACE_LIGHTING as LIGHTING,
  PLANET_SURFACE_SPHERE_SHADING as SPHERE_SHADING } from './planet-surface-lighting.config';

describe('planet surface fragment shader', () => {
  it('applies atmosphere tint before compositing independent texture layers', () => {
    const tintIndex = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('surface.rgb *= uTintColor;');
    const waterLayerIndex = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (uHasWaterTexture)');

    expect(tintIndex).toBeGreaterThan(-1);
    expect(tintIndex).toBeLessThan(waterLayerIndex);
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('vec3 surfaceColor = surface.rgb;');
  });

  it('grades daylight by Sun incidence while keeping the night-side shadow independent', () => {
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'clamp((sunAmount + terminatorWidth) / (1.0 + terminatorWidth), 0.0, 1.0)',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      `float daylight = pow(incidence, ${SPHERE_SHADING.daylightExponent.toFixed(1)});`,
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('surfaceColor * exposure /');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'vec3 shadowedColor = mix(surfaceColor, uShadowTint, uShadowOpacity);',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('mix(shadowedColor, litColor, daylight)');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).not.toContain('pow(max(sunAmount');
  });

  it('lifts the colonization surface without changing Venus lighting or night lights', () => {
    expect(PLANET_SURFACE_FRAGMENT_SHADER)
      .toContain('finalColor = mix(finalColor, litColor, uColonizationLightingMix);');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('uCityLightsIntensity * nightMask');
  });

  it('adds neutral view-dependent sphere shading before emissive city lights', () => {
    expect(PLANET_SURFACE_VERTEX_SHADER).toContain(
      'vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('normalize(cameraPosition - vWorldPosition)');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      `float limbShade = mix(${(1 - SPHERE_SHADING.limbDarkening).toFixed(2)}, 1.0,`,
    );
    const shading = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('finalColor *= limbShade;');
    const cityLights = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (uHasCityLightsTexture)');
    expect(shading).toBeGreaterThan(-1);
    expect(shading).toBeLessThan(cityLights);
  });

  it('has a broad radial falloff even with the Sun directly behind the camera', () => {
    // CPU reference of the shader on a uniformly coloured, front-lit sphere.
    const shadingAtRadius = (radius: number): number => {
      const facing = Math.sqrt(1 - radius * radius);
      return referenceSphereShade(facing, facing);
    };
    const shades = [0, 0.4, 0.7, 0.9, 0.98].map(shadingAtRadius);
    expect(shades[0]).toBeCloseTo(1);
    expect(shades[1]).toBeLessThan(0.9);
    expect(shades[2]).toBeGreaterThan(0.5);
    expect(shades[2]).toBeLessThan(0.7);
    expect(shades[3]).toBeLessThan(0.35);
    expect(shades[4]).toBeLessThan(0.2);
    for (let index = 1; index < shades.length; index += 1) {
      expect(shades[index]).toBeLessThan(shades[index - 1]);
    }
  });

  it('preserves a dark night hemisphere without a lighting kink at the terminator', () => {
    expect(referenceSphereShade(-1, 1)).toBeCloseTo(1 - LIGHTING.darkSideShadowOpacity);
    expect(referenceSphereShade(-0.5, 0.5)).toBeLessThan(0.02);
    const atSunrise = referenceSphereShade(-LIGHTING.terminatorSoftness, 1);
    expect(referenceSphereShade(-LIGHTING.terminatorSoftness - 0.001, 1)).toBe(atSunrise);
    expect(referenceSphereShade(-LIGHTING.terminatorSoftness + 0.001, 1) - atSunrise)
      .toBeLessThan(0.00001);
    const leftSlope = referenceSphereShade(0, 1) - referenceSphereShade(-0.001, 1);
    const rightSlope = referenceSphereShade(0.001, 1) - referenceSphereShade(0, 1);
    expect(Math.abs(rightSlope - leftSlope)).toBeLessThan(0.00001);
  });

  it('uses bounded exposure that keeps bright texture values distinct instead of clipping them', () => {
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      '(vec3(1.0) + surfaceColor * max(exposure - 1.0, 0.0))',
    );
    // CPU reference of the shader expression: white stays white, intermediate tones stay distinct.
    for (const exposure of [0, 0.5, 1, 1.5, 4]) {
      const inputs = [0, 0.1, 0.5, 0.8, 0.9, 1];
      const outputs = inputs.map((value) =>
        value * exposure / (1 + value * Math.max(exposure - 1, 0)),
      );
      expect(outputs[0]).toBe(0);
      expect(outputs[5]).toBeCloseTo(Math.min(exposure, 1));
      for (let index = 1; index < outputs.length; index += 1) {
        expect(outputs[index]).toBeLessThanOrEqual(1);
        expect(outputs[index]).toBeGreaterThanOrEqual(outputs[index - 1]);
        if (exposure > 0) expect(outputs[index]).toBeGreaterThan(outputs[index - 1]);
      }
    }
  });

  it('adds sunlit inset glow after neutral shading but never in the unlit preview path', () => {
    const unlit = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (!uLightingEnabled)');
    const shading = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('finalColor *= limbShade;');
    const glow = PLANET_SURFACE_FRAGMENT_SHADER.indexOf(
      'finalColor += uSunlitGlowColor * uSunlitGlowOpacity * sunlitEdge;',
    );
    const cities = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (uHasCityLightsTexture)');
    expect(glow).toBeGreaterThan(unlit);
    expect(glow).toBeGreaterThan(shading);
    expect(glow).toBeLessThan(cities);
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'float insetDistance = 1.0 - sqrt(max(0.0, 1.0 - viewFacing * viewFacing));',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'float glowDaylight = uLightingOverride >= 0.0 ? daylight : smoothstep(0.0, 0.35, sunAmount);',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'exp(-glowDistance * glowDistance) * glowDaylight',
    );
  });

  it('uses defined smoothstep edges and preserves night-only city lights', () => {
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      '1.0 - smoothstep(-terminatorWidth, terminatorWidth, sunAmount)',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('uCityLightsIntensity * nightMask');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).not.toContain(
      'smoothstep(terminatorWidth, -terminatorWidth',
    );
  });

  it('decodes the nearest RGBA region mask with the shared SphereGeometry UV convention', () => {
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'vec2 maskUv = vec2(vUv.x + 0.25, vUv.y)',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'floor(regionMask.r * 255.0 + 0.5) +',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain(
      'floor(regionMask.g * 255.0 + 0.5) * 256.0',
    );
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('dFdx(maskUv) * uRegionBoundaryWidth');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('dFdy(maskUv) * uRegionBoundaryWidth');
    expect(PLANET_SURFACE_FRAGMENT_SHADER.match(/uniform sampler2D/g)).toHaveLength(8);
    const overlay = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (uHasRegionMask && uRegionOverlayEnabled)');
    const unlit = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (!uLightingEnabled)');
    const cityLights = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('if (uHasCityLightsTexture)');
    expect(overlay).toBeGreaterThan(-1);
    expect(overlay).toBeGreaterThan(cityLights);
    expect(overlay).toBeGreaterThan(unlit);
  });

  it('keeps unreachable areas dimmed even when hovered or selected', () => {
    const dim = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('finalColor *= 1.0 - unreachable * 0.35;');
    const boundary = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('finalColor = mix(finalColor, boundaryColor,');
    const hovered = PLANET_SURFACE_FRAGMENT_SHADER.indexOf(
      'finalColor = mix(finalColor, uRegionHoveredColor, hovered * uRegionHoveredOpacity);',
    );
    const selected = PLANET_SURFACE_FRAGMENT_SHADER.indexOf(
      'finalColor = mix(finalColor, uRegionSelectedColor, selected * uRegionSelectedOpacity);',
    );
    const emphasisDim = PLANET_SURFACE_FRAGMENT_SHADER.indexOf(
      'finalColor *= 1.0 - unreachable * 0.2 * max(hovered, selected);',
    );
    expect(dim).toBeGreaterThan(-1);
    expect(dim).toBeLessThan(boundary);
    expect(boundary).toBeLessThan(hovered);
    expect(hovered).toBeLessThan(selected);
    expect(emphasisDim).toBeGreaterThan(selected);
  });

  it('has no hex overlay sampling or unused object-normal varying', () => {
    expect(PLANET_SURFACE_FRAGMENT_SHADER).not.toMatch(/honeycomb/i);
    expect(PLANET_SURFACE_FRAGMENT_SHADER).not.toContain('vObjectNormal');
    expect(PLANET_SURFACE_VERTEX_SHADER).not.toContain('vObjectNormal');
  });

  it('dithers final output in both lit and unlit paths to reduce display banding', () => {
    const commonIndex = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('#include <common>');
    const ditheringIndex = PLANET_SURFACE_FRAGMENT_SHADER.indexOf('#include <dithering_pars_fragment>');

    expect(commonIndex).toBeGreaterThan(-1);
    expect(ditheringIndex).toBeGreaterThan(commonIndex);
    expect(PLANET_SURFACE_FRAGMENT_SHADER.match(/#include <dithering_fragment>/g)).toHaveLength(2);
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toMatch(
      /linearToOutputTexel\([^;]+;\s*#include <dithering_fragment>/g,
    );
  });
});

function referenceSphereShade(sunAmount: number, viewFacing: number): number {
  const width = LIGHTING.terminatorSoftness;
  const incidence = Math.max(0, Math.min(1, (sunAmount + width) / (1 + width)));
  const daylight = incidence ** SPHERE_SHADING.daylightExponent;
  const t = Math.max(0, Math.min(1, viewFacing / SPHERE_SHADING.limbSoftness));
  const limb = 1 - SPHERE_SHADING.limbDarkening * (1 - t * t * (3 - 2 * t));
  return ((1 - LIGHTING.darkSideShadowOpacity) + LIGHTING.darkSideShadowOpacity * daylight) * limb;
}
