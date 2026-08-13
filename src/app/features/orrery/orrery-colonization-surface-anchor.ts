import type { ColonizationSurfaceBounds, RegionCoordinates } from '@app/core/models';
import * as THREE from 'three';

const OUTWARD_AXIS = new THREE.Vector3(0, 0, 1);

/** Places a planar overlay tangent to a sphere at authored latitude/longitude. */
export function anchorColonizationSurface(group: THREE.Group, coordinates: RegionCoordinates,
  radius: number, offset: number, rotationDegrees: number): void {
  const latitude = THREE.MathUtils.degToRad(coordinates.latitude);
  const longitude = THREE.MathUtils.degToRad(coordinates.longitude);
  const normal = new THREE.Vector3(
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude),
  ).normalize();
  group.position.copy(normal).multiplyScalar(radius * offset);
  group.quaternion.setFromUnitVectors(OUTWARD_AXIS, normal);
  group.rotateZ(THREE.MathUtils.degToRad(rotationDegrees));
}

export function getColonizationSurfaceScale(bounds: ColonizationSurfaceBounds,
  radius: number): THREE.Vector2 {
  return new THREE.Vector2(
    radius * THREE.MathUtils.degToRad(bounds.longitudeRadiusDegrees),
    radius * THREE.MathUtils.degToRad(bounds.latitudeRadiusDegrees),
  );
}
