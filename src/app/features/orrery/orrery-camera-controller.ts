import * as THREE from 'three';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  ORRERY_CAMERA_TRANSITION_MS,
  ORRERY_PLANET_CAMERA_DISTANCE_FACTOR,
  PLANET_ORBITS,
} from './orrery-scene.config';
import { getPlanetFocusViewConfig } from './orrery-focus.config';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;
const ZOOM_EASING_X1 = 0.65;
const ZOOM_EASING_Y1 = 0;
const ZOOM_EASING_X2 = 0.35;
const ZOOM_EASING_Y2 = 1;
const BEZIER_NEWTON_ITERATIONS = 6;
const BEZIER_MIN_SLOPE = 0.000001;

export interface OrreryViewportSize {
  readonly width: number;
  readonly height: number;
}

export class OrreryCameraController {
  private readonly overviewPosition = new THREE.Vector3(
    DEFAULT_ORRERY_CAMERA_CONFIG.position.x,
    DEFAULT_ORRERY_CAMERA_CONFIG.position.y,
    DEFAULT_ORRERY_CAMERA_CONFIG.position.z
  );
  private readonly overviewTarget = new THREE.Vector3(
    DEFAULT_ORRERY_CAMERA_CONFIG.lookAt.x,
    DEFAULT_ORRERY_CAMERA_CONFIG.lookAt.y,
    DEFAULT_ORRERY_CAMERA_CONFIG.lookAt.z
  );
  private readonly viewDirection = this.overviewPosition
    .clone()
    .sub(this.overviewTarget)
    .normalize();
  private readonly currentTarget = this.overviewTarget.clone();
  private readonly startPosition = this.overviewPosition.clone();
  private readonly startTarget = this.overviewTarget.clone();
  private readonly destinationPosition = new THREE.Vector3();
  private readonly destinationTarget = new THREE.Vector3();
  private readonly focusOffset = new THREE.Vector3();
  private readonly screenRight = new THREE.Vector3();
  private readonly screenUp = new THREE.Vector3();
  private transitionStartMs: number | null = null;
  private activePlanetId: string | null = null;

  constructor(
    private readonly getCamera: () => OrreryCamera,
    private readonly getSelectedPlanetId: () => string | null,
    private readonly planetMeshes: ReadonlyMap<string, THREE.Mesh>
  ) {}

  update(timestampMs: number): void {
    const camera = this.getCamera();
    const selectedPlanetId = this.resolveSelectedPlanetId();
    if (selectedPlanetId !== this.activePlanetId) {
      this.activePlanetId = selectedPlanetId;
      this.transitionStartMs = timestampMs;
      this.startPosition.copy(camera.position);
      this.startTarget.copy(this.currentTarget);
    }

    this.resolveDestination(selectedPlanetId);
    const progress = this.resolveTransitionProgress(timestampMs);
    if (progress === null) {
      camera.position.copy(this.destinationPosition);
      this.currentTarget.copy(this.destinationTarget);
    } else {
      const easedProgress = resolveOrreryZoomEasing(progress);
      camera.position.lerpVectors(this.startPosition, this.destinationPosition, easedProgress);
      this.currentTarget.lerpVectors(this.startTarget, this.destinationTarget, easedProgress);
    }
    camera.lookAt(this.currentTarget);
  }

  private resolveSelectedPlanetId(): string | null {
    const planetId = this.getSelectedPlanetId();
    return planetId && this.planetMeshes.has(planetId) && PLANET_ORBITS[planetId] ? planetId : null;
  }

  private resolveDestination(planetId: string | null): void {
    if (!planetId) {
      this.destinationPosition.copy(this.overviewPosition);
      this.destinationTarget.copy(this.overviewTarget);
      return;
    }

    const planetPosition = this.planetMeshes.get(planetId)?.position;
    const orbitConfig = PLANET_ORBITS[planetId];
    if (!planetPosition || !orbitConfig) return;
    const focus = getPlanetFocusViewConfig(planetId);
    const zoom = Math.max(0.1, focus.zoom);
    const focusDistance = (orbitConfig.visualRadius * ORRERY_PLANET_CAMERA_DISTANCE_FACTOR) / zoom;
    const camera = this.getCamera();
    const viewport = getVisibleViewportSize(camera, focusDistance);
    this.screenRight.crossVectors(camera.up, this.viewDirection).normalize();
    this.screenUp.crossVectors(this.viewDirection, this.screenRight).normalize();
    this.focusOffset
      .copy(this.screenRight)
      .multiplyScalar(-focus.offsetX * viewport.width)
      .addScaledVector(this.screenUp, -focus.offsetY * viewport.height);
    this.destinationTarget.copy(planetPosition).add(this.focusOffset);
    this.destinationPosition
      .copy(this.viewDirection)
      .multiplyScalar(focusDistance)
      .add(this.destinationTarget);
  }

  private resolveTransitionProgress(timestampMs: number): number | null {
    if (this.transitionStartMs === null) return null;
    const progress = Math.min(
      1,
      Math.max(0, (timestampMs - this.transitionStartMs) / ORRERY_CAMERA_TRANSITION_MS)
    );
    if (progress === 1) this.transitionStartMs = null;
    return progress;
  }
}

export function resolveOrreryZoomEasing(progress: number): number {
  const clampedProgress = Math.min(1, Math.max(0, progress));
  if (clampedProgress === 0 || clampedProgress === 1) return clampedProgress;

  let curvePosition = clampedProgress;
  for (let iteration = 0; iteration < BEZIER_NEWTON_ITERATIONS; iteration += 1) {
    const slope = getCubicBezierSlope(curvePosition, ZOOM_EASING_X1, ZOOM_EASING_X2);
    if (Math.abs(slope) < BEZIER_MIN_SLOPE) break;
    const error =
      getCubicBezierCoordinate(curvePosition, ZOOM_EASING_X1, ZOOM_EASING_X2) - clampedProgress;
    curvePosition = Math.min(1, Math.max(0, curvePosition - error / slope));
  }

  return getCubicBezierCoordinate(curvePosition, ZOOM_EASING_Y1, ZOOM_EASING_Y2);
}

export function getVisibleViewportSize(camera: OrreryCamera, distance: number): OrreryViewportSize {
  if (camera instanceof THREE.OrthographicCamera) {
    return {
      width: (camera.right - camera.left) / camera.zoom,
      height: (camera.top - camera.bottom) / camera.zoom,
    };
  }
  const height = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance;
  return { width: height * camera.aspect, height };
}

function getCubicBezierCoordinate(position: number, point1: number, point2: number): number {
  const inversePosition = 1 - position;
  return (
    3 * inversePosition * inversePosition * position * point1 +
    3 * inversePosition * position * position * point2 +
    position * position * position
  );
}

function getCubicBezierSlope(position: number, point1: number, point2: number): number {
  const inversePosition = 1 - position;
  return (
    3 * inversePosition * inversePosition * point1 +
    6 * inversePosition * position * (point2 - point1) +
    3 * position * position * (1 - point2)
  );
}
