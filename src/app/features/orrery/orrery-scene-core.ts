import * as THREE from 'three';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  DEFAULT_ORRERY_GRID_OPTIONS,
} from './orrery-scene.config';
import type { OrreryGridOptions, PlanetOrreryConfig } from './orrery-scene.types';
import {
  FULL_ORRERY_SAFE_FRAME,
  type OrrerySafeFrame,
} from './orrery-camera-math';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;

export function createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.toneMapping = THREE.NoToneMapping;
  return renderer;
}

export function createCamera(aspect: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(DEFAULT_ORRERY_CAMERA_CONFIG.fov, aspect, 0.1, 500);
  const { x: positionX, y: positionY, z: positionZ } = DEFAULT_ORRERY_CAMERA_CONFIG.position;
  const { x: lookAtX, y: lookAtY, z: lookAtZ } = DEFAULT_ORRERY_CAMERA_CONFIG.lookAt;
  camera.position.set(positionX, positionY, positionZ);
  camera.lookAt(lookAtX, lookAtY, lookAtZ);
  camera.updateProjectionMatrix();
  return camera;
}

export function updateCameraAspect(
  camera: OrreryCamera,
  aspect: number,
  safeFrame: OrrerySafeFrame = FULL_ORRERY_SAFE_FRAME,
): void {
  if (camera instanceof THREE.OrthographicCamera) {
    const viewHeight = DEFAULT_ORRERY_CAMERA_CONFIG.orthographicViewHeight / safeFrame.heightRatio;
    const viewWidth = viewHeight * aspect;
    camera.left = -viewWidth / 2;
    camera.right = viewWidth / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
  } else {
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(
      Math.tan(THREE.MathUtils.degToRad(DEFAULT_ORRERY_CAMERA_CONFIG.fov) / 2) /
        safeFrame.heightRatio,
    ));
  }

  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = -safeFrame.centerNdcX;
  camera.projectionMatrix.elements[9] = -safeFrame.centerNdcY;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

export function createLights(scene: THREE.Scene): void {
  scene.add(new THREE.AmbientLight(0xffffff, 0.08));
}

export function buildEclipticGrid(
  scene: THREE.Scene,
  orbitConfigs: Record<string, PlanetOrreryConfig>,
  options: OrreryGridOptions
): THREE.Object3D {
  const opacity = options.opacity ?? DEFAULT_ORRERY_GRID_OPTIONS.gridOpacity;
  const showRadialSpokes =
    options.showRadialSpokes ?? DEFAULT_ORRERY_GRID_OPTIONS.showRadialSpokes;
  const radialSpokeCount =
    options.radialSpokeCount ?? DEFAULT_ORRERY_GRID_OPTIONS.radialSpokeCount;
  const yOffset = options.yOffset ?? DEFAULT_ORRERY_GRID_OPTIONS.yOffset;
  const radii = Object.values(orbitConfigs)
    .map((config) => config.orreryRadius)
    .filter((radius) => radius > 0)
    .sort((a, b) => a - b);
  const outerRadius = radii.at(-1) ?? 0;
  const circleSegments = 96;
  const lineCount = radii.length * circleSegments + (showRadialSpokes ? radialSpokeCount : 0);
  const positions = new Float32Array(lineCount * 2 * 3);
  let offset = 0;

  for (const radius of radii) {
    for (let segment = 0; segment < circleSegments; segment += 1) {
      const startAngle = (segment / circleSegments) * Math.PI * 2;
      const endAngle = ((segment + 1) / circleSegments) * Math.PI * 2;
      positions[offset++] = Math.cos(startAngle) * radius;
      positions[offset++] = yOffset;
      positions[offset++] = Math.sin(startAngle) * radius;
      positions[offset++] = Math.cos(endAngle) * radius;
      positions[offset++] = yOffset;
      positions[offset++] = Math.sin(endAngle) * radius;
    }
  }

  if (showRadialSpokes && outerRadius > 0) {
    for (let spoke = 0; spoke < radialSpokeCount; spoke += 1) {
      const angle = (spoke / radialSpokeCount) * Math.PI * 2;
      positions[offset++] = 0;
      positions[offset++] = yOffset;
      positions[offset++] = 0;
      positions[offset++] = Math.cos(angle) * outerRadius;
      positions[offset++] = yOffset;
      positions[offset++] = Math.sin(angle) * outerRadius;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(options.color),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const grid = new THREE.LineSegments(geometry, material);
  scene.add(grid);
  return grid;
}
