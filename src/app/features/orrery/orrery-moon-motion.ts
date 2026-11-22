import type { MoonData } from '@app/core/models';
import * as THREE from 'three';

const MOON_SPEED_SCALE = 0.025;
const MOON_PERIOD_COMPRESSION = 0.7;
const DEGREES_TO_RADIANS = Math.PI / 180;

export type MoonRotationDirection = 'prograde' | 'retrograde';

/** Maps physical periods to readable motion while preserving period order and direction. */
export function getMoonVisualAngularSpeed(
  periodEarthDays: number,
  direction: MoonRotationDirection,
): number {
  const directionMultiplier = direction === 'retrograde' ? -1 : 1;
  return directionMultiplier * MOON_SPEED_SCALE / Math.pow(periodEarthDays, MOON_PERIOD_COMPRESSION);
}

export function applyMoonAxialRotation(
  mesh: THREE.Mesh,
  axialTiltDegrees: number,
  rotationAngle: number,
): void {
  mesh.rotation.order = 'XYZ';
  mesh.rotation.x = axialTiltDegrees * DEGREES_TO_RADIANS;
  mesh.rotation.y = rotationAngle;
}

export function createMoonHitArea(
  definition: MoonData,
): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> {
  const radius = Math.max(definition.visual.visualRadius * 1.8, 0.16);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hitArea = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
  hitArea.name = `${definition.id}-hit-area`;
  hitArea.userData = { bodyId: definition.id, moonId: definition.id };
  return hitArea;
}

export function createMoonOrbit(
  definition: MoonData,
  orbitColor: string,
): THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial> {
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(definition.visual.orbitRadius, 0.008, 4, 72),
    new THREE.MeshBasicMaterial({ color: orbitColor, transparent: true, opacity: 0.35 }),
  );
  orbit.rotation.x = Math.PI / 2 - definition.visual.inclinationDegrees * DEGREES_TO_RADIANS;
  orbit.name = `${definition.id}-orbit`;
  orbit.visible = false;
  return orbit;
}
