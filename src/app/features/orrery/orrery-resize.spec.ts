import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveOrrerySafeFrame } from './orrery-camera-math';
import { updateCameraAspect } from './orrery-scene-core';
import { DEFAULT_ORRERY_CAMERA_CONFIG } from './orrery-scene.config';

const insets = { top: 104, bottom: 88, left: 256, right: 0 };

describe('orrery two-axis viewport fitting', () => {
  it.each([
    { width: 1600, height: 900 },
    { width: 1600, height: 400 },
    { width: 600, height: 900 },
  ])('fits the reference composition into both safe axes at $width x $height', (viewport) => {
    const frame = resolveOrrerySafeFrame(viewport, insets);
    const camera = new THREE.PerspectiveCamera();
    updateCameraAspect(camera, viewport.width / viewport.height, frame);
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(DEFAULT_ORRERY_CAMERA_CONFIG.fov) / 2) * 20;
    const corner = new THREE.Vector3(halfHeight * 16 / 9, halfHeight, -20).project(camera);
    expect(corner.x).toBeLessThanOrEqual(frame.widthRatio + 1e-10);
    expect(corner.y).toBeLessThanOrEqual(frame.heightRatio + 1e-10);
    expect(Math.max(corner.x / frame.widthRatio, corner.y / frame.heightRatio)).toBeCloseTo(1);
  });

  it('shrinks projected bodies on height-only AND width-only resize and restores size', () => {
    const camera = new THREE.PerspectiveCamera();
    const pixelRadius = (width: number, height: number): number => {
      updateCameraAspect(camera, width / height,
        resolveOrrerySafeFrame({ width, height }, insets));
      return new THREE.Vector3(0, 1, -20).project(camera).y * height / 2;
    };
    const initial = pixelRadius(1600, 900);
    expect(pixelRadius(1600, 400)).toBeLessThan(initial);
    expect(pixelRadius(600, 900)).toBeLessThan(initial);
    expect(pixelRadius(1600, 900)).toBeCloseTo(initial);
  });

  it('also fits orthographic cameras without distorting aspect', () => {
    const camera = new THREE.OrthographicCamera();
    const frame = resolveOrrerySafeFrame({ width: 600, height: 900 }, insets);
    updateCameraAspect(camera, 600 / 900, frame);
    const halfHeight = DEFAULT_ORRERY_CAMERA_CONFIG.orthographicViewHeight / 2;
    const corner = new THREE.Vector3(halfHeight * 16 / 9, halfHeight, -20).project(camera);
    expect(corner.x).toBeCloseTo(frame.widthRatio);
    expect(corner.y).toBeLessThan(frame.heightRatio);
    expect((camera.right - camera.left) / (camera.top - camera.bottom)).toBeCloseTo(600 / 900);
  });
});