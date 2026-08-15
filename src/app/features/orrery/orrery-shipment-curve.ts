import * as THREE from 'three';

export interface OrreryShipmentCurve {
  readonly kind: 'quadratic';
  readonly start: THREE.Vector3;
  readonly control: THREE.Vector3;
  readonly end: THREE.Vector3;
}

export interface OrreryOrbitalShipmentCurve {
  readonly kind: 'orbital';
  readonly originRadius: number;
  readonly destinationRadius: number;
  readonly launchAngle: number;
  readonly clockwiseSweep: number;
}

export type ShipmentCurve = OrreryShipmentCurve | OrreryOrbitalShipmentCurve;

export function buildShipmentCurve(start: THREE.Vector3,
  end: THREE.Vector3, curvature: number): OrreryShipmentCurve {
  const flatStart = start.clone().setY(0);
  const flatEnd = end.clone().setY(0);
  const midpoint = flatStart.clone().add(flatEnd).multiplyScalar(0.5);
  const distance = start.distanceTo(end);
  const radial = midpoint.lengthSq() > 0.0001 ? midpoint.clone().normalize() : new THREE.Vector3(1, 0, 0);
  const control = midpoint.add(radial.multiplyScalar(distance * curvature));
  return { kind: 'quadratic', start: flatStart, control, end: flatEnd };
}

export function buildOrbitalShipmentCurve(originRadius: number, destinationRadius: number,
  launchAngle: number, arrivalAngle: number): OrreryOrbitalShipmentCurve {
  return {
    kind: 'orbital',
    originRadius,
    destinationRadius,
    launchAngle,
    clockwiseSweep: normalizeRadians(launchAngle - arrivalAngle),
  };
}

export function sampleShipmentCurve(curve: ShipmentCurve,
  progress: number): THREE.Vector3 {
  if (curve.kind === 'orbital') return sampleOrbitalCurve(curve, clampProgress(progress));
  return new THREE.QuadraticBezierCurve3(curve.start, curve.control, curve.end)
    .getPoint(clampProgress(progress));
}

export function sampleShipmentTrailPoints(curve: ShipmentCurve, progress: number,
  trailFraction: number, segmentCount: number): THREE.Vector3[] {
  const end = clampProgress(progress);
  const start = Math.max(0, end - trailFraction);
  const segments = Math.max(2, segmentCount);
  return Array.from({ length: segments + 1 }, (_, index) =>
    sampleShipmentCurve(curve, start + (end - start) * index / segments));
}

function sampleOrbitalCurve(curve: OrreryOrbitalShipmentCurve, progress: number): THREE.Vector3 {
  const semiMajorAxis = (curve.originRadius + curve.destinationRadius) / 2;
  const eccentricity = Math.abs(curve.destinationRadius - curve.originRadius) /
    (curve.originRadius + curve.destinationRadius);
  const radialSign = curve.originRadius <= curve.destinationRadius ? 1 : -1;
  const semiLatusRectum = semiMajorAxis * (1 - eccentricity ** 2);
  const radius = semiLatusRectum /
    (1 + radialSign * eccentricity * Math.cos(Math.PI * progress));
  const angle = curve.launchAngle - curve.clockwiseSweep * progress;
  return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
}

function clampProgress(progress: number): number {
  return Math.min(1, Math.max(0, progress));
}

function normalizeRadians(angle: number): number {
  const fullTurn = Math.PI * 2;
  return ((angle % fullTurn) + fullTurn) % fullTurn;
}
