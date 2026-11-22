import { PLANET_SURFACE_SPHERE_SHADING as SPHERE_SHADING } from './planet-surface-lighting.config';

export const PLANET_SURFACE_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;

void main() {
  vUv = uv;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const PLANET_SURFACE_FRAGMENT_SHADER = `
uniform sampler2D uBaseTexture;
uniform bool uHasBaseTexture;
uniform sampler2D uWaterTexture;
uniform bool uHasWaterTexture;
uniform float uWaterOpacity;
uniform sampler2D uGreenTexture;
uniform bool uHasGreenTexture;
uniform float uGreenOpacity;
uniform sampler2D uLavaTexture;
uniform bool uHasLavaTexture;
uniform float uLavaOpacity;
uniform sampler2D uCloudTexture;
uniform bool uHasCloudTexture;
uniform float uCloudOpacity;
uniform float uCloudOffset;
uniform sampler2D uCityLightsTexture;
uniform bool uHasCityLightsTexture;
uniform float uCityLightsIntensity;
uniform vec3 uBaseColor;
uniform vec3 uTintColor;
uniform vec3 uSunDirection;
uniform float uLitBrightness;
uniform float uShadowOpacity;
uniform vec3 uShadowTint;
uniform float uTerminatorSoftness;
uniform bool uLightingEnabled;
uniform float uLightingOverride;
uniform float uFocusOpacity;
uniform float uSunlitGlowOpacity;
uniform float uSunlitGlowWidth;
uniform vec3 uSunlitGlowColor;

#include <common>
#include <dithering_pars_fragment>

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;

vec4 blendLayer(vec4 surface, vec4 layer, float opacity) {
  float alpha = clamp(layer.a * opacity, 0.0, 1.0);
  return vec4(mix(surface.rgb, layer.rgb, alpha), max(surface.a, alpha));
}

void main() {
  vec4 surface = uHasBaseTexture ? texture2D(uBaseTexture, vUv) : vec4(uBaseColor, 1.0);
  surface.rgb *= uTintColor;
  if (uHasWaterTexture) {
    surface = blendLayer(surface, texture2D(uWaterTexture, vUv), uWaterOpacity);
  }
  if (uHasGreenTexture) {
    surface = blendLayer(surface, texture2D(uGreenTexture, vUv), uGreenOpacity);
  }
  if (uHasLavaTexture) {
    surface = blendLayer(surface, texture2D(uLavaTexture, vUv), uLavaOpacity);
  }
  if (uHasCloudTexture) {
    vec2 cloudUv = vec2(fract(vUv.x + uCloudOffset), vUv.y);
    surface = blendLayer(surface, texture2D(uCloudTexture, cloudUv), uCloudOpacity);
  }
  vec3 surfaceColor = surface.rgb;
  if (!uLightingEnabled) {
    gl_FragColor = linearToOutputTexel(vec4(surfaceColor, surface.a * uFocusOpacity));
    #include <dithering_fragment>
    return;
  }

  float sunAmount = dot(normalize(vWorldNormal), normalize(uSunDirection));
  float terminatorWidth = max(uTerminatorSoftness, 0.001);
  // Ascending edges are required by GLSL; reversed smoothstep edges are undefined.
  float nightMask = 1.0 - smoothstep(-terminatorWidth, terminatorWidth, sunAmount);
  // Softened cosine falloff: no bright plateau and no slope join at sunAmount = 0.
  float incidence = clamp((sunAmount + terminatorWidth) / (1.0 + terminatorWidth), 0.0, 1.0);
  float daylight = pow(incidence, ${SPHERE_SHADING.daylightExponent.toFixed(1)});
  // Venus infrastructure overrides both surface lighting and night-only city lights.
  if (uLightingOverride >= 0.0) {
    daylight = clamp(uLightingOverride, 0.0, 1.0);
    nightMask = 1.0 - daylight;
  }
  // Bounded exposure lifts midtones but preserves white and bright texture detail without clipping.
  float exposure = max(uLitBrightness, 0.0);
  vec3 litColor = surfaceColor * exposure /
    (vec3(1.0) + surfaceColor * max(exposure - 1.0, 0.0));
  vec3 shadowedColor = mix(surfaceColor, uShadowTint, uShadowOpacity);
  vec3 finalColor = mix(shadowedColor, litColor, daylight);

  // A subtle neutral radial shade models curvature even when the Sun is behind the camera.
  vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
  float viewFacing = max(dot(normalize(vWorldNormal), viewDirection), 0.0);
  float limbShade = mix(${(1 - SPHERE_SHADING.limbDarkening).toFixed(2)}, 1.0,
    smoothstep(0.0, ${SPHERE_SHADING.limbSoftness.toFixed(2)}, viewFacing));
  finalColor *= limbShade;

  // Independent, broader atmospheric glow INSIDE the sunlit limb; the outer halo is untouched.
  // Convert N.V to a silhouette-relative radial distance so width is a fraction of body radius.
  float insetDistance = 1.0 - sqrt(max(0.0, 1.0 - viewFacing * viewFacing));
  float glowDistance = insetDistance / max(uSunlitGlowWidth, 0.001);
  float glowDaylight = uLightingOverride >= 0.0 ? daylight : smoothstep(0.0, 0.35, sunAmount);
  float sunlitEdge = exp(-glowDistance * glowDistance) * glowDaylight;
  finalColor += uSunlitGlowColor * uSunlitGlowOpacity * sunlitEdge;

  if (uHasCityLightsTexture) {
    vec4 cityLights = texture2D(uCityLightsTexture, vUv);
    finalColor += cityLights.rgb * cityLights.a * uCityLightsIntensity * nightMask;
  }
  gl_FragColor = linearToOutputTexel(vec4(finalColor, surface.a * uFocusOpacity));
  #include <dithering_fragment>
}
`;
