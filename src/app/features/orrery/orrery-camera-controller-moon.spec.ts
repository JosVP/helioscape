import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OrreryCameraController } from './orrery-camera-controller';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
} from './orrery-scene.config';

describe('OrreryCameraController moon focus', () => {
  it('keeps the planet viewing angle and translates with the selected moon', () => {
    const camera = new THREE.PerspectiveCamera(60, 1);
    camera.position.set(0, 4, 8);
    const earth = new THREE.Mesh();
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.1));
    moon.position.set(1.35, 0, 0);
    moon.userData = { moonId: 'moon', parentId: 'earth' };
    const controller = new OrreryCameraController(
      () => camera,
      () => 'moon',
      new Map([['earth', earth], ['moon', moon]]),
    );
    const focusNdc = new THREE.Vector2(
      DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.x * 2 - 1,
      1 - DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.y * 2,
    );

    controller.update(0);
    const presented = controller.update(STANDARD_MOTION_DURATION_MS);
    camera.updateMatrixWorld();
    const cameraFromMoon = camera.position.clone().sub(moon.position).normalize();
    const projectedMoon = moon.position.clone().project(camera);

    expect(cameraFromMoon.dot(new THREE.Vector3(
      DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.cameraAngle.x,
      DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.cameraAngle.y,
      DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.cameraAngle.z,
    ).normalize())).toBeGreaterThan(0.99);
    expect(projectedMoon.x).toBeCloseTo(focusNdc.x);
    expect(projectedMoon.y).toBeCloseTo(focusNdc.y);
    expect(camera.position.distanceTo(moon.position)).toBeGreaterThan(3);
    expect(presented.presentedBodyIds).toEqual(['moon', 'earth']);
    expect(presented.carouselActive).toBe(false);

    const cameraOffset = camera.position.clone().sub(moon.position);
    moon.position.set(0, 0, 1.35);
    controller.update(STANDARD_MOTION_DURATION_MS + 16);
    expect(camera.position.clone().sub(moon.position).distanceTo(cameraOffset)).toBeCloseTo(0);
  });

  it('slides the selected moon system horizontally when another planet is selected', () => {
    const camera = new THREE.PerspectiveCamera(60, 1);
    camera.position.set(0, 4, 8);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(0.6));
    earth.position.set(11, 0, 0);
    const moon = makeMoon('moon', 'earth', 12.35);
    const mars = new THREE.Mesh(new THREE.SphereGeometry(0.45));
    mars.position.set(0, 0, 15.8);
    const phobos = makeMoon('phobos', 'mars', 0.8);
    phobos.position.add(mars.position);
    let selectedBodyId = 'moon';
    const meshes = new Map([
      ['earth', earth], ['moon', moon], ['mars', mars], ['phobos', phobos],
    ]);
    const controller = new OrreryCameraController(
      () => camera, () => selectedBodyId, meshes,
    );

    controller.update(0);
    controller.update(STANDARD_MOTION_DURATION_MS);
    selectedBodyId = 'mars';
    const start = controller.update(STANDARD_MOTION_DURATION_MS + 100);
    const cameraStart = camera.position.clone();
    camera.updateMatrixWorld();
    const moonStartX = moon.position.clone().project(camera).x;
    const marsStartX = mars.position.clone().project(camera).x;

    earth.position.set(11, 0, 0);
    moon.position.set(12.35, 0, 0);
    mars.position.set(0, 0, 15.8);
    phobos.position.set(0.8, 0, 15.8);
    const middle = controller.update(STANDARD_MOTION_DURATION_MS * 1.5 + 100);
    camera.updateMatrixWorld();

    expect(start.carouselActive).toBe(true);
    expect(start.presentedBodyIds).toEqual(
      expect.arrayContaining(['earth', 'moon', 'mars', 'phobos']),
    );
    expect(middle.carouselActive).toBe(true);
    expect(camera.position.distanceTo(cameraStart)).toBeCloseTo(0);
    expect(moon.position.clone().project(camera).x).toBeLessThan(moonStartX);
    expect(mars.position.clone().project(camera).x).toBeLessThan(marsStartX);
    expect(moon.position.distanceTo(earth.position)).toBeCloseTo(1.35);
    expect(phobos.position.distanceTo(mars.position)).toBeCloseTo(0.8);
  });
});

function makeMoon(id: string, parentId: string, x: number): THREE.Mesh {
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.1));
  moon.position.set(x, 0, 0);
  moon.userData = { moonId: id, parentId };
  return moon;
}
