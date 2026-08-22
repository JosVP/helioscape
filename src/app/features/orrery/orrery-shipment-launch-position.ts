import type { ActiveOrreryShipmentDot } from '@app/core/models';
import * as THREE from 'three';

/** Places Earth cargo at the appropriate solar-facing or solar-away surface point. */
export function resolveShipmentLaunchPosition(dot: ActiveOrreryShipmentDot,
  originPosition: THREE.Vector3, originMesh: THREE.Mesh | undefined,
  spriteRadius: number): THREE.Vector3 {
  if (dot.kind !== 'cargo' || dot.originPlanetId !== 'earth' || !originMesh ||
      (dot.destinationPlanetId !== 'mars' && dot.destinationPlanetId !== 'venus')) {
    return originPosition;
  }
  const radialDirection = originPosition.clone().setY(0);
  if (radialDirection.lengthSq() === 0) return originPosition;
  if (!originMesh.geometry.boundingSphere) originMesh.geometry.computeBoundingSphere();
  const bounds = originMesh.geometry.boundingSphere;
  const radius = (bounds?.radius ?? 0) * Math.max(
    originMesh.scale.x, originMesh.scale.y, originMesh.scale.z,
  );
  const direction = dot.destinationPlanetId === 'mars' ? 1 : -1;
  const surfaceOffset = Math.max(0, radius - spriteRadius);
  return originPosition.clone().addScaledVector(radialDirection.normalize(), surfaceOffset * direction);
}
