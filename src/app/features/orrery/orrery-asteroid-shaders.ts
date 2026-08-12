export const ASTEROID_VERTEX_SHADER = `
attribute float aOrbitalPeriod;
attribute float aSpinRate;
attribute vec3 aSpinAxis;

uniform float uVisualFrames;
uniform float uOrbitSpeedFactor;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;

vec3 rotateAroundAxis(vec3 value, vec3 axis, float angle) {
  float cosine = cos(angle);
  float sine = sin(angle);
  return value * cosine + cross(axis, value) * sine + axis * dot(axis, value) * (1.0 - cosine);
}

vec3 rotateAroundSun(vec3 value, float angle) {
  float cosine = cos(angle);
  float sine = sin(angle);
  return vec3(
    value.x * cosine - value.z * sine,
    value.y,
    value.x * sine + value.z * cosine
  );
}

void main() {
  float spinAngle = uVisualFrames * aSpinRate;
  vec3 spunPosition = rotateAroundAxis(position, aSpinAxis, spinAngle);
  vec3 spunNormal = rotateAroundAxis(normal, aSpinAxis, spinAngle);
  vec3 worldPosition = (modelMatrix * instanceMatrix * vec4(spunPosition, 1.0)).xyz;
  vec3 worldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * spunNormal);
  float orbitAngle = -uVisualFrames * uOrbitSpeedFactor / aOrbitalPeriod;

  vUv = uv;
  vWorldPosition = rotateAroundSun(worldPosition, orbitAngle);
  vWorldNormal = normalize(rotateAroundSun(worldNormal, orbitAngle));
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorldPosition, 1.0);
}
`;

export const ASTEROID_FRAGMENT_SHADER = `
uniform sampler2D uTexture;
uniform vec3 uSunColor;
uniform vec3 uShadowTint;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;

void main() {
  vec4 surface = texture2D(uTexture, vUv);
  float sunAmount = dot(normalize(vWorldNormal), normalize(-vWorldPosition));
  float lightAmount = smoothstep(-0.18, 0.35, sunAmount);
  vec3 shadowedColor = surface.rgb * uShadowTint;
  vec3 sunlitColor = surface.rgb * uSunColor;
  vec3 finalColor = mix(shadowedColor, sunlitColor, lightAmount);
  gl_FragColor = linearToOutputTexel(vec4(finalColor, surface.a));
}
`;
