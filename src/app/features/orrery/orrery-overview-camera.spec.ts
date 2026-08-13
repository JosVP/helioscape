import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OrreryCameraController } from './orrery-camera-controller';
import { resolveOrrerySafeFrame } from './orrery-camera-math';
import { updateCameraAspect } from './orrery-scene-core';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
} from './orrery-scene.config';

function positionCamera(camera: THREE.PerspectiveCamera): void {
  camera.position.set(
    DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.x,
    DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.y,
    DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.z,
  );
}

describe('orrery overview camera', () => {
  it('centres the configured inner target without moving or rotating the camera', () => {
    const viewport = { width: 1200, height: 800 };
    const safeFrame = resolveOrrerySafeFrame(
      viewport,
      { top: 104, right: 0, bottom: 88, left: 256 },
    );
    const camera = new THREE.PerspectiveCamera();
    positionCamera(camera);
    updateCameraAspect(camera, viewport.width / viewport.height, safeFrame);
    const controller = new OrreryCameraController(
      () => camera, () => null, new Map(), () => safeFrame,
    );

    controller.update(0);
    camera.updateMatrixWorld();
    const configuredTarget = new THREE.Vector3(
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.lookAt.x,
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.lookAt.y,
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.lookAt.z,
    );
    const projectedTarget = configuredTarget.project(camera);
    const actualDirection = camera.getWorldDirection(new THREE.Vector3());
    const expectedDirection = new THREE.Vector3(
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.lookAt.x
        - DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.x,
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.lookAt.y
        - DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.y,
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.lookAt.z
        - DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.z,
    ).normalize();

    expect(projectedTarget.x).toBeCloseTo(0);
    expect(projectedTarget.y).toBeCloseTo(0);
    expect(camera.position.x).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.x);
    expect(camera.position.y).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.y);
    expect(camera.position.z).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.z);
    expect(actualDirection.distanceTo(expectedDirection)).toBeCloseTo(0);
  });

  it('uses the independent outer camera angle and target', () => {
    const camera = new THREE.PerspectiveCamera(DEFAULT_ORRERY_CAMERA_CONFIG.fov, 16 / 9);
    positionCamera(camera);
    camera.updateProjectionMatrix();
    const controller = new OrreryCameraController(() => camera, () => null, new Map());
    const outerTarget = new THREE.Vector3(
      DEFAULT_ORRERY_CAMERA_CONFIG.outerRing.lookAt.x,
      DEFAULT_ORRERY_CAMERA_CONFIG.outerRing.lookAt.y,
      DEFAULT_ORRERY_CAMERA_CONFIG.outerRing.lookAt.z,
    );
    const expectedPosition = new THREE.Vector3(
      DEFAULT_ORRERY_CAMERA_CONFIG.outerRing.cameraAngle.x,
      DEFAULT_ORRERY_CAMERA_CONFIG.outerRing.cameraAngle.y,
      DEFAULT_ORRERY_CAMERA_CONFIG.outerRing.cameraAngle.z,
    );
    const expectedDirection = outerTarget.clone().sub(expectedPosition).normalize();

    controller.update(0, 'outer');
    controller.update(STANDARD_MOTION_DURATION_MS, 'outer');
    camera.updateMatrixWorld();
    const projectedOuterTarget = outerTarget.clone().project(camera);

    expect(camera.position.distanceTo(expectedPosition)).toBeCloseTo(0);
    expect(projectedOuterTarget.x).toBeCloseTo(0);
    expect(projectedOuterTarget.y).toBeCloseTo(0);
    expect(camera.getWorldDirection(new THREE.Vector3()).distanceTo(expectedDirection))
      .toBeCloseTo(0);
  });
});
