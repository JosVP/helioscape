import * as THREE from 'three';
import { ORRERY_PLANET_CAMERA_DISTANCE_FACTOR } from './orrery-scene.config';
import { getOrreryBodyVisualRadius } from './orrery-body-focus';

export function isOrreryMoonFocusBody(
  id: string,
  focusMeshes: ReadonlyMap<string, THREE.Mesh>,
): boolean {
  return typeof focusMeshes.get(id)?.userData['moonId'] === 'string';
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
  includeEntireSystems = false,
): string[] {
  const expanded = new Set(ids);
  const systemIds = new Set<string>();
  for (const id of ids) {
    const parentId = focusMeshes.get(id)?.userData['parentId'];
    const systemId = typeof parentId === 'string' ? parentId : id;
    systemIds.add(systemId);
    if (typeof parentId === 'string') expanded.add(systemId);
  }
  if (includeEntireSystems) {
    for (const [id, mesh] of focusMeshes) {
      const parentId = mesh.userData['parentId'];
      const systemId = typeof parentId === 'string' ? parentId : id;
      if (systemIds.has(systemId)) expanded.add(id);
    }
  }
  return [...expanded];
}
