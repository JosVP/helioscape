import type { PlanetRotationDirection } from '@app/core/models';
import * as THREE from 'three';

const DEGREES_TO_RADIANS = Math.PI / 180;

export function getSignedPlanetSpinSpeed(
  speed: number,
  direction: PlanetRotationDirection,
): number {
  return direction === 'retrograde' ? -speed : speed;
}

export function applyPlanetAxialRotation(
  mesh: THREE.Mesh,
  axialTiltDegrees: number,
  rotationY: number,
  manualRotationX = 0,
): void {
  mesh.rotation.order = 'XYZ';
  mesh.rotation.x = axialTiltDegrees * DEGREES_TO_RADIANS + manualRotationX;
  mesh.rotation.y = rotationY;
}
