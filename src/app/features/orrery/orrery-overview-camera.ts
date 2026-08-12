import * as THREE from 'three';

export type OrreryOverviewZoom = 'inner' | 'outer';

export function setOrreryOverviewDestination(
  zoom: OrreryOverviewZoom,
  innerPosition: THREE.Vector3,
  outerPosition: THREE.Vector3,
  innerTarget: THREE.Vector3,
  outerTarget: THREE.Vector3,
  destinationPosition: THREE.Vector3,
  destinationTarget: THREE.Vector3,
): void {
  destinationTarget.copy(zoom === 'inner' ? innerTarget : outerTarget);
  destinationPosition.copy(zoom === 'inner' ? innerPosition : outerPosition);
}
