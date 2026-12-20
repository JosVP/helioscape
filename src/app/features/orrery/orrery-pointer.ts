import * as THREE from 'three';
import type { OrreryRegionMask } from './orrery-region-mask.model';

export interface OrreryPointerResolver {
  readonly camera: THREE.Camera;
  readonly canvas: HTMLCanvasElement;
  readonly raycaster: THREE.Raycaster;
  readonly pointer: THREE.Vector2;
  readonly targets: THREE.Object3D[];
}

export interface OrreryRegionPointerResolver extends OrreryPointerResolver {
  readonly planetMesh: THREE.Mesh;
  readonly regionMask: OrreryRegionMask;
}

export function getRegionPointerTargets(planetMesh: THREE.Mesh): THREE.Object3D[] {
  let root: THREE.Object3D = planetMesh;
  while (root.parent) root = root.parent;
  const targets: THREE.Object3D[] = [];
  root.traverseVisible(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (object === planetMesh || materials.some(isDepthOccluder)) {
      targets.push(object);
    }
  });
  return targets;
}

export function resolveOrreryPlanetFromPointer(event: MouseEvent, resolver: OrreryPointerResolver): string | null {
  const bounds = resolver.canvas.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return null;
  resolver.pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  resolver.pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  resolver.raycaster.setFromCamera(resolver.pointer, resolver.camera);
  const hits = resolver.raycaster.intersectObjects(resolver.targets);
  return (hits[0]?.object.userData['bodyId'] as string | undefined) ??
    (hits[0]?.object.userData['planetId'] as string | undefined) ?? null;
}

export function resolveOrreryRegionFromPointer(event: MouseEvent,
  resolver: OrreryRegionPointerResolver): string | null {
  const bounds = resolver.canvas.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return null;
  resolver.pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  resolver.pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  resolver.raycaster.setFromCamera(resolver.pointer, resolver.camera);
  const hit = resolver.raycaster.intersectObjects(resolver.targets, false).find(intersection => {
    if (intersection.object === resolver.planetMesh) return true;
    if (!(intersection.object instanceof THREE.Mesh)) return false;
    const material = intersection.object.material;
    const faceMaterial = Array.isArray(material)
      ? material[intersection.face?.materialIndex ?? 0] : material;
    return !!faceMaterial && isDepthOccluder(faceMaterial);
  });
  if (hit?.object !== resolver.planetMesh || !hit.uv) return null;
  return resolver.regionMask.resolveRegionAtUv(hit.uv.x, hit.uv.y);
}

function isDepthOccluder(material: THREE.Material): boolean {
  return material.visible && material.depthTest && material.depthWrite && material.colorWrite;
}
