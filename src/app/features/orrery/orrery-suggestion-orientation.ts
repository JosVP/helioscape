import * as THREE from 'three';
import type { RegionCoordinates } from '@app/core/models';

export interface OrrerySuggestionOrientation {
  readonly rotationX: number;
  readonly rotationY: number;
}

/** Find the closest camera-facing presentation within the existing manual tilt limits. */
export function getSuggestionOrientation(coordinates: RegionCoordinates, planet: THREE.Object3D,
  camera: THREE.Camera, axialTilt: number): OrrerySuggestionOrientation {
  planet.updateWorldMatrix(true, false);
  camera.updateWorldMatrix(true, false);
  const direction = camera instanceof THREE.OrthographicCamera
    ? camera.getWorldDirection(new THREE.Vector3()).negate()
    : camera.getWorldPosition(new THREE.Vector3()).sub(planet.getWorldPosition(new THREE.Vector3())).normalize();
  if (planet.parent) direction.transformDirection(new THREE.Matrix4().copy(planet.parent.matrixWorld).invert());
  const latitude = THREE.MathUtils.degToRad(coordinates.latitude);
  const longitude = THREE.MathUtils.degToRad(coordinates.longitude);
  const score = (manualX: number): number => {
    const angle = axialTilt + manualX;
    const y = Math.cos(angle) * direction.y + Math.sin(angle) * direction.z;
    const z = -Math.sin(angle) * direction.y + Math.cos(angle) * direction.z;
    return Math.sin(latitude) * y + Math.cos(latitude) * Math.hypot(direction.x, z);
  };
  const steps = 180, step = Math.PI / steps;
  let best = -Math.PI / 2;
  for (let index = 1; index <= steps; index++) {
    const candidate = -Math.PI / 2 + index * step;
    if (score(candidate) > score(best)) best = candidate;
  }
  let left = Math.max(-Math.PI / 2, best - step), right = Math.min(Math.PI / 2, best + step);
  for (let iteration = 0; iteration < 30; iteration++) {
    const a = left + (right - left) / 3, b = right - (right - left) / 3;
    if (score(a) < score(b)) left = a; else right = b;
  }
  const rotationX = (left + right) / 2, angle = axialTilt + rotationX;
  const z = -Math.sin(angle) * direction.y + Math.cos(angle) * direction.z;
  return { rotationX, rotationY: Math.atan2(direction.x, z) - longitude };
}
