import * as THREE from 'three';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;

/** Converts a transit direction to a rounded camera-facing sprite angle. */
export function getTransitSpriteRotation(
  position: THREE.Vector3,
  nextPosition: THREE.Vector3,
  camera: OrreryCamera,
): number {
  const currentScreenPosition = position.clone().project(camera);
  const nextScreenPosition = nextPosition.clone().project(camera);
  const directionX = nextScreenPosition.x - currentScreenPosition.x;
  const directionY = nextScreenPosition.y - currentScreenPosition.y;
  if (directionX === 0 && directionY === 0) return 0;
  const degrees = Math.round(THREE.MathUtils.radToDeg(Math.atan2(-directionX, directionY)));
  return THREE.MathUtils.degToRad(degrees);
}
