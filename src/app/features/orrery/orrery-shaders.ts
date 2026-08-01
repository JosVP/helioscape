export const PLANET_DAY_NIGHT_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vWorldNormal;

void main() {
  vUv = uv;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const PLANET_DAY_NIGHT_FRAGMENT_SHADER = `
uniform sampler2D uBaseTexture;
uniform bool uHasBaseTexture;
uniform vec3 uBaseColor;
uniform vec3 uTintColor;
uniform vec3 uSunDirection;
uniform float uLitBrightness;
uniform float uShadowOpacity;
uniform vec3 uShadowTint;
uniform float uTerminatorSoftness;
uniform bool uLightingEnabled;
uniform float uFocusOpacity;

varying vec2 vUv;
varying vec3 vWorldNormal;

void main() {
  vec4 baseSample = uHasBaseTexture ? texture2D(uBaseTexture, vUv) : vec4(uBaseColor, 1.0);
  vec3 baseColor = baseSample.rgb * uTintColor;

  if (!uLightingEnabled) {
    gl_FragColor = linearToOutputTexel(vec4(baseColor, baseSample.a * uFocusOpacity));
    return;
  }

  float sunAmount = dot(normalize(vWorldNormal), normalize(uSunDirection));
  float terminatorWidth = max(uTerminatorSoftness, 0.001);
  float nightMask = smoothstep(terminatorWidth, -terminatorWidth, sunAmount);
  vec3 litColor = baseColor * uLitBrightness;
  vec3 shadowedColor = mix(baseColor, uShadowTint, uShadowOpacity);
  vec3 finalColor = mix(litColor, shadowedColor, nightMask);

  gl_FragColor = linearToOutputTexel(vec4(finalColor, baseSample.a * uFocusOpacity));
}
`;

export const PLANET_LAYER_FRAGMENT_SHADER = `
uniform sampler2D uLayerTexture;
uniform vec3 uSunDirection;
uniform float uOpacity;
uniform float uLitBrightness;
uniform float uShadowOpacity;
uniform float uTerminatorSoftness;
uniform float uLayerIntensity;
uniform bool uNightOnly;
uniform bool uLightingEnabled;

varying vec2 vUv;
varying vec3 vWorldNormal;

void main() {
  vec4 layerSample = texture2D(uLayerTexture, vUv);

  if (!uLightingEnabled) {
    gl_FragColor = linearToOutputTexel(
      vec4(layerSample.rgb * uLayerIntensity, layerSample.a * uOpacity)
    );
    return;
  }

  float sunAmount = dot(normalize(vWorldNormal), normalize(uSunDirection));
  float terminatorWidth = max(uTerminatorSoftness, 0.001);
  float nightMask = smoothstep(terminatorWidth, -terminatorWidth, sunAmount);
  float visibilityMask = uNightOnly ? nightMask : 1.0;
  float brightness = uNightOnly ? 1.0 : mix(uLitBrightness, max(0.0, 1.0 - uShadowOpacity), nightMask);
  vec3 finalColor = layerSample.rgb * brightness * uLayerIntensity;
  float finalAlpha = layerSample.a * uOpacity * visibilityMask;

  gl_FragColor = linearToOutputTexel(vec4(finalColor, finalAlpha));
}
`;

export const ATMOSPHERE_GLOW_VERTEX_SHADER = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const ATMOSPHERE_GLOW_FRAGMENT_SHADER = `
uniform sampler2D uGlowTexture;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uFocusOpacity;

varying vec2 vUv;

void main() {
  vec4 glowSample = texture2D(uGlowTexture, vUv);
  float alpha = clamp(glowSample.a * uOpacity * uFocusOpacity, 0.0, 1.0);

  if (alpha <= 0.001) discard;
  gl_FragColor = linearToOutputTexel(vec4(uColor, alpha));
}
`;

export const ORBIT_RING_VERTEX_SHADER = `
varying vec2 vLocalPosition;

void main() {
  vLocalPosition = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const ORBIT_RING_FRAGMENT_SHADER = `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uRadius;
uniform float uLineWidthPx;

varying vec2 vLocalPosition;

void main() {
  float distanceFromSun = length(vLocalPosition);
  float signedDistance = abs(distanceFromSun - uRadius);
  float pixelWidth = max(fwidth(distanceFromSun), 0.0001);
  float halfLineWidth = max(uLineWidthPx * 0.5 * pixelWidth, pixelWidth);
  float alpha = 1.0 - smoothstep(halfLineWidth, halfLineWidth + pixelWidth, signedDistance);

  if (alpha <= 0.001) discard;

  gl_FragColor = linearToOutputTexel(vec4(uColor, alpha * uOpacity));
}
`;
