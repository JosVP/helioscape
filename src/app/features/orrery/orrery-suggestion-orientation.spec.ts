import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import { getSuggestionOrientation } from './orrery-suggestion-orientation';

describe('suggestion globe orientation', () => {
  it.each(['perspective', 'orthographic'])('faces geographic anchors toward a %s camera', kind => {
    const parent = new THREE.Group();
    parent.rotation.set(0.13, -0.4, 0.22);
    parent.position.set(1, -2, 0.5);
    const planet = new THREE.Object3D();
    planet.position.set(3, 1, -2);
    parent.add(planet);
    const camera = kind === 'perspective'
      ? new THREE.PerspectiveCamera(45, 1, 0.1, 100)
      : new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
    camera.position.set(8, 4, 12);
    camera.lookAt(2, 0, 0);
    for (const [longitude, latitude, tilt] of [[160, -35, 0.44], [-120, 65, -0.1], [20, 0, 0.2]]) {
      const target = getSuggestionOrientation({ latitude, longitude }, planet, camera, tilt);
      planet.rotation.set(tilt + target.rotationX, target.rotationY, 0, 'XYZ');
      planet.updateWorldMatrix(true, false);
      const lat = THREE.MathUtils.degToRad(latitude), lon = THREE.MathUtils.degToRad(longitude);
      const normal = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat),
        Math.cos(lat) * Math.cos(lon)).transformDirection(planet.matrixWorld);
      const view = camera instanceof THREE.OrthographicCamera
        ? camera.getWorldDirection(new THREE.Vector3()).negate()
        : camera.getWorldPosition(new THREE.Vector3()).sub(planet.getWorldPosition(new THREE.Vector3())).normalize();
      // Check the best achievable facing under the existing manual tilt limits.
      const localView = view.clone().transformDirection(new THREE.Matrix4().copy(parent.matrixWorld).invert());
      let best = -1;
      for (let i = 0; i <= 180; i++) {
        const x = tilt - Math.PI / 2 + i * Math.PI / 180;
        const y = Math.cos(x) * localView.y + Math.sin(x) * localView.z;
        const z = -Math.sin(x) * localView.y + Math.cos(x) * localView.z;
        best = Math.max(best, Math.sin(lat) * y + Math.cos(lat) * Math.hypot(localView.x, z));
      }
      expect(normal.dot(view)).toBeGreaterThanOrEqual(best - 0.00001);
      expect(normal.dot(view)).toBeGreaterThan(0.7);
      expect(Math.abs(target.rotationX)).toBeLessThanOrEqual(Math.PI / 2);
    }
  });

  it.each([marsMap, venusMap])('brings POC anchors onto the visible hemisphere', map => {
    const planet = new THREE.Object3D();
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(3, 4, 10);
    for (const { interiorAnchor: anchor } of map.boundaries) {
      const [longitude, latitude] = anchor;
      const target = getSuggestionOrientation({ latitude, longitude }, planet, camera, 0.4);
      planet.rotation.set(0.4 + target.rotationX, target.rotationY, 0, 'XYZ');
      planet.updateWorldMatrix(true, false);
      const lat = THREE.MathUtils.degToRad(latitude), lon = THREE.MathUtils.degToRad(longitude);
      const normal = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat),
        Math.cos(lat) * Math.cos(lon)).transformDirection(planet.matrixWorld);
      expect(normal.dot(camera.position.clone().normalize())).toBeGreaterThan(0.5);
    }
  });
});
