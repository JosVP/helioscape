import * as THREE from 'three';
import type { OrreryTransitEasing } from '@app/core/models';

export interface OrreryTransitCurve {
  readonly originRadius: number;
  readonly destinationRadius: number;
  readonly launchAngle: number;
  readonly clockwiseSweep: number;
}

export function buildHohmannTransitCurve(start: THREE.Vector3, end: THREE.Vector3): OrreryTransitCurve {
  const launchAngle = Math.atan2(start.z, start.x);
  const arrivalAngle = Math.atan2(end.z, end.x);
  return {
    originRadius: start.length(),
    destinationRadius: end.length(),
    launchAngle,
    clockwiseSweep: normalizeSignedRadians(launchAngle - arrivalAngle),
  };
}

export function buildProgradeInwardTransitCurve(
  start: THREE.Vector3,
  end: THREE.Vector3,
): OrreryTransitCurve {
  const launchAngle = Math.atan2(start.z, start.x);
  const arrivalAngle = Math.atan2(end.z, end.x);
  return {
    originRadius: start.length(),
    destinationRadius: end.length(),
    launchAngle,
    clockwiseSweep: normalizePositiveRadians(launchAngle - arrivalAngle),
  };
}

export function resolveProgradeImpactPosition(
  destinationCenter: THREE.Vector3,
  contactDistance: number,
): THREE.Vector3 {
  const progradeVelocity = new THREE.Vector3(
    destinationCenter.z,
    0,
    -destinationCenter.x,
  ).normalize();
  const impactOffset = progradeVelocity.cross(new THREE.Vector3(0, 1, 0))
    .multiplyScalar(contactDistance);
  return destinationCenter.clone().add(impactOffset);
}

export function sampleTransitPosition(curve: OrreryTransitCurve, progress: number): THREE.Vector3 {
  const normalized = clampProgress(progress);
  const semiMajorAxis = (curve.originRadius + curve.destinationRadius) / 2;
  const eccentricity = Math.abs(curve.destinationRadius - curve.originRadius) /
    (curve.originRadius + curve.destinationRadius);
  const radialSign = curve.originRadius <= curve.destinationRadius ? 1 : -1;
  const semiLatusRectum = semiMajorAxis * (1 - eccentricity ** 2);
  const radius = semiLatusRectum /
    (1 + radialSign * eccentricity * Math.cos(Math.PI * normalized));
  const angle = curve.launchAngle - curve.clockwiseSweep * normalized;
  return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
}

export function sampleTransitTrail(
  curve: OrreryTransitCurve,
  progress: number,
  trailFraction: number,
  segmentCount: number,
): THREE.Vector3[] {
  const end = clampProgress(progress);
  const start = Math.max(0, end - trailFraction);
  const segments = Math.max(2, segmentCount);
  return Array.from({ length: segments + 1 }, (_, index) =>
    sampleTransitPosition(curve, start + (end - start) * index / segments));
}

function clampProgress(progress: number): number {
  return Math.min(1, Math.max(0, progress));
}

function normalizeSignedRadians(angle: number): number {
  const fullTurn = Math.PI * 2;
  return ((angle + Math.PI) % fullTurn + fullTurn) % fullTurn - Math.PI;
}

function normalizePositiveRadians(angle: number): number {
  const fullTurn = Math.PI * 2;
  return ((angle % fullTurn) + fullTurn) % fullTurn;
}

export function applyTransitEasing(progress: number, easing: OrreryTransitEasing): number {
  const normalized = clampProgress(progress);
  return easing === 'ease_out' ? 1 - (1 - normalized) ** 3 : normalized;
}

export function createGradientTrailMaterial(opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: opacity } },
    vertexShader: `attribute float aTrailOpacity; varying float vTrailOpacity;
      void main() { vTrailOpacity = aTrailOpacity; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vTrailOpacity;
      void main() { gl_FragColor = vec4(uColor, uOpacity * vTrailOpacity); }`,
    transparent: true,
    depthWrite: false,
  });
}

export function updateGradientTrail(
  line: THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial>,
  points: readonly THREE.Vector3[],
): void {
  line.geometry.setFromPoints([...points]);
  line.geometry.setAttribute('aTrailOpacity', new THREE.Float32BufferAttribute(
    Array.from({ length: points.length }, (_, index) => index / Math.max(1, points.length - 1)), 1,
  ));
}
