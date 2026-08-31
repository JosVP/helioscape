export const PLANET_SURFACE_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vObjectNormal;

void main() {
  vUv = uv;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vObjectNormal = normalize(normal);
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
uniform sampler2D uHoneycombTexture;
uniform bool uHasHoneycombTexture;
uniform float uHoneycombOpacity;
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

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vObjectNormal;

vec4 blendLayer(vec4 surface, vec4 layer, float opacity) {
  float alpha = clamp(layer.a * opacity, 0.0, 1.0);
  return vec4(mix(surface.rgb, layer.rgb, alpha), max(surface.a, alpha));
}

vec4 sampleHoneycomb(vec3 objectNormal) {
  vec3 normal = normalize(objectNormal);
  vec3 weights = pow(abs(normal), vec3(6.0));
  weights /= max(weights.x + weights.y + weights.z, 0.001);
  vec4 xProjection = texture2D(uHoneycombTexture, normal.zy * 0.5 + 0.5);
  vec4 yProjection = texture2D(uHoneycombTexture, normal.xz * 0.5 + 0.5);
  vec4 zProjection = texture2D(uHoneycombTexture, normal.xy * 0.5 + 0.5);
  return xProjection * weights.x + yProjection * weights.y + zProjection * weights.z;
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
  if (uHasHoneycombTexture) {
    surface = blendLayer(surface, sampleHoneycomb(vObjectNormal), uHoneycombOpacity);
  }

  vec3 surfaceColor = surface.rgb;
  if (!uLightingEnabled) {
    gl_FragColor = linearToOutputTexel(vec4(surfaceColor, surface.a * uFocusOpacity));
    return;
  }

  float sunAmount = dot(normalize(vWorldNormal), normalize(uSunDirection));
  float terminatorWidth = max(uTerminatorSoftness, 0.001);
  float nightMask = smoothstep(terminatorWidth, -terminatorWidth, sunAmount);
  if (uLightingOverride >= 0.0) {
    nightMask = 1.0 - uLightingOverride;
  }
  vec3 litColor = surfaceColor * uLitBrightness;
  vec3 shadowedColor = mix(surfaceColor, uShadowTint, uShadowOpacity);
  vec3 finalColor = mix(litColor, shadowedColor, nightMask);

  if (uHasCityLightsTexture) {
    vec4 cityLights = texture2D(uCityLightsTexture, vUv);
    finalColor += cityLights.rgb * cityLights.a * uCityLightsIntensity * nightMask;
  }
  gl_FragColor = linearToOutputTexel(vec4(finalColor, surface.a * uFocusOpacity));
}
`;
