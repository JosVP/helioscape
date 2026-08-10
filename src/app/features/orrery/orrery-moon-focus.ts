import * as THREE from 'three';
import { ORRERY_PLANET_CAMERA_DISTANCE_FACTOR } from './orrery-scene.config';
import { getOrreryBodyVisualRadius } from './orrery-body-focus';

export function isOrreryMoonFocusBody(
  id: string,
  focusMeshes: ReadonlyMap<string, THREE.Mesh>,
): boolean {
  return typeof focusMeshes.get(id)?.userData['moonId'] === 'string';
}

export function resolveOrreryBodyViewDirection(
  mesh: THREE.Mesh,
  focusMeshes: ReadonlyMap<string, THREE.Mesh>,
  fallback: THREE.Vector3,
  target: THREE.Vector3,
): THREE.Vector3 {
  const parentId = mesh.userData['parentId'];
  const parent = typeof parentId === 'string' ? focusMeshes.get(parentId) : undefined;
  if (!parent) return target.copy(fallback);
  target.copy(mesh.position).sub(parent.position);
  return target.lengthSq() > 0.001 ? target.normalize() : target.copy(fallback);
}

export function resolveOrreryBodyFocusDistance(
  id: string,
  mesh: THREE.Mesh,
  focusMeshes: ReadonlyMap<string, THREE.Mesh>,
  defaultDistance: number,
): number {
  const parentId = mesh.userData['parentId'];
  const parent = typeof parentId === 'string' ? focusMeshes.get(parentId) : undefined;
  if (!parent || typeof parentId !== 'string') return defaultDistance;
  const parentFocusDistance = getOrreryBodyVisualRadius(parentId, parent) *
    ORRERY_PLANET_CAMERA_DISTANCE_FACTOR;
  const moonToParentDistance = mesh.position.distanceTo(parent.position);
  return Math.max(defaultDistance, parentFocusDistance - moonToParentDistance);
}

export function expandOrreryPresentedBodyIds(
  ids: readonly string[],
  focusMeshes: ReadonlyMap<string, THREE.Mesh>,
): string[] {
  const expanded = new Set(ids);
  for (const id of ids) {
    const parentId = focusMeshes.get(id)?.userData['parentId'];
    if (typeof parentId === 'string') expanded.add(parentId);
  }
  return [...expanded];
}
