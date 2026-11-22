import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fitOrreryAtmosphereToSilhouette } from './orrery-atmosphere-frame';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';

describe('atmosphere tangent silhouette', () => {
  it.each([-15.8, 0, 15.8])('matches sphere tangent rays at orbit side %s', (x) => {
    const camera = new THREE.PerspectiveCamera(33, 16 / 9);
    camera.position.set(0, 0.02, 26);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const center = new THREE.Vector3(x, 0, -3);
    const radius = 0.55;
    const plane = new THREE.Object3D();
    plane.position.copy(center);
    const scale = fitOrreryAtmosphereToSilhouette(camera, radius, plane.position);
    plane.up.copy(camera.up);
    plane.lookAt(camera.position);
    const contourRadius = scale / ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale;

    // Every projected contour ray must be tangent, including the radially stretched sides.
    for (let index = 0; index < 32; index += 1) {
      const angle = index * Math.PI / 16;
      const point = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0)
        .multiplyScalar(contourRadius).applyQuaternion(plane.quaternion).add(plane.position);
      const ndc = point.clone().project(camera);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      expect(ray.ray.distanceToPoint(center)).toBeCloseTo(radius, 8);
      expect(point.distanceTo(center)).toBeCloseTo(radius, 8);
    }
  });

  it('handles translated and rotated cameras without assuming a world origin', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(12, 8, 20);
    camera.lookAt(5, 2, -3);
    camera.updateMatrixWorld();
    const center = new THREE.Vector3(8, 1, -3);
    const position = center.clone();
    const scale = fitOrreryAtmosphereToSilhouette(camera, 1, position);
    const radius = scale / ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale;
    expect(radius * radius + position.distanceToSquared(center)).toBeCloseTo(1);
    expect(position.clone().sub(center).cross(camera.position.clone().sub(center)).length())
      .toBeCloseTo(0);
  });

  it('stays finite when the camera is inside the body', () => {
    const camera = new THREE.PerspectiveCamera();
    const position = new THREE.Vector3(0, 0, -0.5);
    expect(fitOrreryAtmosphereToSilhouette(camera, 1, position)).toBe(2.5);
    expect(position.toArray()).toEqual([0, 0, -0.5]);
  });
});