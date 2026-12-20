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
uniform bool uOceanAtlas;
uniform bool uOceanBaseline;
uniform bool uOceanFull;
uniform vec4 uOceanPoints[10];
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
uniform sampler2D uRegionMaskTexture;
uniform bool uHasRegionMask;
uniform sampler2D uRegionReachTexture;
uniform bool uHasRegionReach;
uniform float uRegionReachHeight;
uniform bool uRegionOverlayEnabled;
uniform float uSelectedRegionSlot;
uniform float uHoveredRegionSlot;
uniform vec3 uRegionBoundaryColor;
uniform vec3 uRegionSelectedColor;
uniform vec3 uRegionHoveredColor;
uniform float uRegionBoundaryOpacity;
uniform float uRegionBoundaryWidth;
uniform float uRegionSelectedOpacity;
uniform float uRegionHoveredOpacity;
uniform vec3 uBaseColor;
uniform vec3 uTintColor;
uniform vec3 uSunDirection;
uniform float uLitBrightness;
uniform float uShadowOpacity;
uniform vec3 uShadowTint;
uniform float uTerminatorSoftness;
uniform bool uLightingEnabled;
uniform float uLightingOverride;
uniform float uColonizationLightingMix;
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

float oceanReveal(vec2 uv) {
  // Match geographicPositionToSphereUv: U = 0.25 + longitude / 360.
  float longitude = (fract(uv.x + 0.25) - 0.5) * 6.28318530718;
  float latitude = (uv.y - 0.5) * 3.14159265359;
  vec3 position = vec3(cos(latitude) * cos(longitude), sin(latitude),
    cos(latitude) * sin(longitude));
  float revealed = 0.0;
  for (int i = 0; i < 10; i++) {
    revealed = max(revealed, step(uOceanPoints[i].w, dot(position, uOceanPoints[i].xyz)));
  }
  return uOceanFull ? 1.0 : revealed;
}

float regionDiff(vec2 uv, vec2 label) {
  vec2 other = texture2D(uRegionMaskTexture, uv).rg;
  return step(0.5 / 255.0, max(abs(label.r - other.r), abs(label.g - other.g)));
}

void main() {
  vec4 surface = uHasBaseTexture ? texture2D(uBaseTexture, vUv) : vec4(uBaseColor, 1.0);
  surface.rgb *= uTintColor;
  if (uHasWaterTexture) {
    if (uOceanAtlas) {
      // Wrapped longitude; vertical gutters isolate the two 1024x512 images.
      vec2 oceanUv = vec2(vUv.x, (511.0 + vUv.y * 512.0) / 2048.0);
      vec4 ocean = texture2D(uWaterTexture, oceanUv);
      float visible = oceanReveal(vUv);
      if (uOceanBaseline) {
        vec2 baselineUv = vec2(vUv.x, (1535.0 + vUv.y * 512.0) / 2048.0);
        surface = blendLayer(surface, texture2D(uWaterTexture, baselineUv),
          uWaterOpacity * ocean.a * visible);
      }
      surface = blendLayer(surface, ocean, visible);
    } else {
      surface = blendLayer(surface, texture2D(uWaterTexture, vUv), uWaterOpacity);
    }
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
  finalColor = mix(finalColor, litColor, uColonizationLightingMix);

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
  if (uHasRegionMask && uRegionOverlayEnabled) {
    // SphereGeometry's longitude-zero meridian is at U=0.25.
    vec2 maskUv = vec2(vUv.x + 0.25, vUv.y);
    vec4 regionMask = texture2D(uRegionMaskTexture, maskUv);
    float regionSlot = floor(regionMask.r * 255.0 + 0.5) +
      floor(regionMask.g * 255.0 + 0.5) * 256.0;
    vec2 dx = dFdx(maskUv) * uRegionBoundaryWidth * 0.5;
    vec2 dy = dFdy(maskUv) * uRegionBoundaryWidth * 0.5;
    float boundary = (
      regionDiff(maskUv + dx, regionMask.rg) + regionDiff(maskUv - dx, regionMask.rg) +
      regionDiff(maskUv + dy, regionMask.rg) + regionDiff(maskUv - dy, regionMask.rg) +
      regionDiff(maskUv + (dx + dy) * 0.7071, regionMask.rg) +
      regionDiff(maskUv - (dx + dy) * 0.7071, regionMask.rg) +
      regionDiff(maskUv + (dx - dy) * 0.7071, regionMask.rg) +
      regionDiff(maskUv - (dx - dy) * 0.7071, regionMask.rg)
    ) * 0.25;
    boundary = min(boundary, 1.0);
    float selected = uSelectedRegionSlot > 0.0
      ? 1.0 - step(0.5, abs(regionSlot - uSelectedRegionSlot)) : 0.0;
    float hovered = uHoveredRegionSlot > 0.0
      ? 1.0 - step(0.5, abs(regionSlot - uHoveredRegionSlot)) : 0.0;
    vec2 reachUv = vec2((mod(regionSlot, 256.0) + 0.5) / 256.0,
      (floor(regionSlot / 256.0) + 0.5) / uRegionReachHeight);
    float reach = uHasRegionReach ? floor(texture2D(uRegionReachTexture, reachUv).r * 255.0 + 0.5) : 0.0;
    float unreachable = 1.0 - step(0.5, abs(reach - 1.0));
    float nearSettlement = 1.0 - step(0.5, abs(reach - 2.0));
    float suggested = 1.0 - step(0.5, abs(reach - 3.0));
    vec3 boundaryColor = mix(uRegionBoundaryColor, uRegionHoveredColor, suggested * 0.6);
    finalColor *= 1.0 - unreachable * 0.35;
    finalColor = mix(finalColor, boundaryColor,
      boundary * min(1.0, uRegionBoundaryOpacity * (1.0 + nearSettlement * 0.35)));
    finalColor = mix(finalColor, uRegionHoveredColor, hovered * uRegionHoveredOpacity);
    finalColor = mix(finalColor, uRegionSelectedColor, selected * uRegionSelectedOpacity);
    finalColor *= 1.0 - unreachable * 0.2 * max(hovered, selected);
  }
  gl_FragColor = linearToOutputTexel(vec4(finalColor, surface.a * uFocusOpacity));
  #include <dithering_fragment>
}
`;
