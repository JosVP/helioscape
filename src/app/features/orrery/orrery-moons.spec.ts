import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { updateOrreryMoons } from './orrery-moons';
import type { OrreryMoonObject } from './orrery-scene.types';

describe('updateOrreryMoons', () => {
  it('keeps a moon on its tilted orbit mesh', () => {
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.008, 4, 72),
      new THREE.MeshBasicMaterial()
    );
    orbit.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(5.145);
    const moon: OrreryMoonObject = {
      id: 'moon',
      targetPlanetId: 'earth',
      mesh: new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial()),
      orbit,
      orbitSpeed: 0.008,
      angle: 0.4,
    };
    const earth = new THREE.Mesh();
    earth.position.set(8, 0, 3);

    updateOrreryMoons(
      new Map([['moon', moon]]),
      new Map([['earth', earth]]),
      {},
      'earth',
      0,
      false,
      1
    );

    const localPosition = moon.mesh.position
      .clone()
      .sub(orbit.position)
      .applyQuaternion(orbit.quaternion.clone().invert());
    expect(localPosition.z).toBeCloseTo(0);
    expect(Math.hypot(localPosition.x, localPosition.y)).toBeCloseTo(1.35);
    expect(moon.mesh.visible).toBe(true);
    expect(moon.orbit.visible).toBe(false);
  });
});
