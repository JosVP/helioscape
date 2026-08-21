import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTransitSpriteRotation } from './orrery-transit-sprite-rotation';

describe('getTransitSpriteRotation', () => {
  it('points an upward-facing SVG left for leftward transit', () => {
    const rotation = getTransitSpriteRotation(
      new THREE.Vector3(), new THREE.Vector3(-1, 0, 0), createScreenCamera(),
    );

    expect(THREE.MathUtils.radToDeg(rotation)).toBe(90);
  });

  it('rounds an up-right transit direction to a whole-degree sprite angle', () => {
    const rotation = getTransitSpriteRotation(
      new THREE.Vector3(), new THREE.Vector3(1, 1, 0), createScreenCamera(),
    );

    expect(THREE.MathUtils.radToDeg(rotation)).toBe(-45);
  });
});

function createScreenCamera(): THREE.OrthographicCamera {
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}
