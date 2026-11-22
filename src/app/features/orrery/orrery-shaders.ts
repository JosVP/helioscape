export const ATMOSPHERE_GLOW_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vViewPosition;

void main() {
  vUv = uv;
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPosition = viewPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`;

export const ATMOSPHERE_GLOW_FRAGMENT_SHADER = `
// Three.js provides this uniform automatically, but only declares it in the vertex prefix.
uniform mat4 projectionMatrix;
uniform sampler2D uGlowTexture;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uFocusOpacity;
uniform vec3 uSphereCenterView;
uniform float uSphereRadius;
uniform bool uPerspective;

varying vec2 vUv;
varying vec3 vViewPosition;

void main() {
  vec4 glowSample = texture2D(uGlowTexture, vUv);
  float alpha = clamp(glowSample.a * uOpacity * uFocusOpacity, 0.0, 1.0);

  // Inset light sits on the front sphere, not behind its own depth-writing surface.
  // Outset light uses the closest ray point, preserving occlusion by unrelated bodies.
  vec3 ray = uPerspective ? normalize(vViewPosition) : vec3(0.0, 0.0, -1.0);
  vec3 origin = uPerspective ? vec3(0.0) : vec3(vViewPosition.xy, 0.0);
  vec3 toCenter = uSphereCenterView - origin;
  float alongRay = dot(toCenter, ray);
  vec3 perpendicular = toCenter - alongRay * ray;
  float discriminant = uSphereRadius * uSphereRadius - dot(perpendicular, perpendicular);
  float frontDistance = alongRay - sqrt(max(0.0, discriminant));
  vec4 depthPosition = projectionMatrix * vec4(
    origin + ray * frontDistance, 1.0);
  float surfaceDepth = 0.5 * (depthPosition.z / depthPosition.w) + 0.5;
  // gl_FragDepth is shared by MSAA samples, unlike the planet's rasterized depth.
  // Cover one pixel's depth slope so steep limbs cannot reject their own glow.
  // Two 24-bit depth steps also cover quantization on nearly flat surfaces.
  float sampleBias = fwidth(surfaceDepth) + 2.0 / 16777216.0;
  // Compute derivatives before discard so all fragment-quad lanes participate.
  if (alpha <= 0.001) discard;
  gl_FragDepth = clamp(surfaceDepth - sampleBias, 0.0, 1.0);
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
