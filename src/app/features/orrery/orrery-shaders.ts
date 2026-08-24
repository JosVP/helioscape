export const ATMOSPHERE_GLOW_VERTEX_SHADER = `
uniform vec2 uSilhouetteDirection;
uniform float uSilhouetteStretch;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 fittedPosition = position;
  fittedPosition.xy += uSilhouetteDirection
    * dot(position.xy, uSilhouetteDirection)
    * (uSilhouetteStretch - 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(fittedPosition, 1.0);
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
