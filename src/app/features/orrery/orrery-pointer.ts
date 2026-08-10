import * as THREE from 'three';

export interface OrreryPointerResolver {
  readonly camera: THREE.Camera;
  readonly canvas: HTMLCanvasElement;
  readonly raycaster: THREE.Raycaster;
  readonly pointer: THREE.Vector2;
  readonly targets: THREE.Object3D[];
}

export function resolveOrreryPlanetFromPointer(event: MouseEvent, resolver: OrreryPointerResolver): string | null {
  resolver.pointer.x = (event.offsetX / resolver.canvas.clientWidth) * 2 - 1;
  resolver.pointer.y = -(event.offsetY / resolver.canvas.clientHeight) * 2 + 1;
  resolver.raycaster.setFromCamera(resolver.pointer, resolver.camera);
  const hits = resolver.raycaster.intersectObjects(resolver.targets);
  return (hits[0]?.object.userData['bodyId'] as string | undefined) ??
    (hits[0]?.object.userData['planetId'] as string | undefined) ?? null;
}
