import * as THREE from 'three';
import type { RegionCoordinates } from '@app/core/models';
import { COLONIZATION_NETWORK_RADIUS } from './orrery-colonization-network-controller';

interface MarkerProjection {
  readonly xPercent: number;
  readonly yPercent: number;
  readonly visible: boolean;
}

export function projectColonizationMarker(coordinates: RegionCoordinates, radius: number,
  planetMesh: THREE.Object3D, camera: THREE.Camera,
  radiusMultiplier = COLONIZATION_NETWORK_RADIUS): MarkerProjection {
  const latitude = THREE.MathUtils.degToRad(coordinates.latitude);
  const longitude = THREE.MathUtils.degToRad(coordinates.longitude);
  const localPosition = new THREE.Vector3(
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude),
  ).multiplyScalar(radius * radiusMultiplier);
  const visible = camera instanceof THREE.OrthographicCamera
    ? isVisibleFromOrthographicCamera(localPosition, radius, planetMesh, camera)
    : isVisibleFromPerspectiveCamera(localPosition, radius, planetMesh, camera);
  const surface = localPosition.applyMatrix4(planetMesh.matrixWorld);
  const projected = surface.project(camera);
  return { xPercent: (projected.x + 1) * 50, yPercent: (1 - projected.y) * 50,
    visible: visible && projected.z >= -1 && projected.z <= 1 &&
      projected.x >= -1 && projected.x <= 1 && projected.y >= -1 && projected.y <= 1 };
}

function isVisibleFromPerspectiveCamera(position: THREE.Vector3, radius: number,
  planet: THREE.Object3D, camera: THREE.Camera): boolean {
  const origin = planet.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
  const ray = new THREE.Vector3().subVectors(position, origin);
  const closest = Math.max(0, Math.min(1, -origin.dot(ray) / ray.lengthSq()));
  return origin.addScaledVector(ray, closest).lengthSq() >= radius * radius;
}

function isVisibleFromOrthographicCamera(position: THREE.Vector3, radius: number,
  planet: THREE.Object3D, camera: THREE.Camera): boolean {
  const direction = camera.getWorldDirection(new THREE.Vector3()).negate()
    .transformDirection(new THREE.Matrix4().copy(planet.matrixWorld).invert());
  const closest = Math.max(0, -position.dot(direction));
  return position.clone().addScaledVector(direction, closest).lengthSq() >= radius * radius;
}
