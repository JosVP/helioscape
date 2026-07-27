import * as THREE from 'three';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  ORRERY_CAMERA_TRANSITION_MS,
  ORRERY_PLANET_CAMERA_DISTANCE_FACTOR,
  PLANET_ORBITS,
} from './orrery-scene.config';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;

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
      const easedProgress = progress * progress * (3 - 2 * progress);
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
    this.destinationTarget.copy(planetPosition);
    this.destinationPosition
      .copy(this.viewDirection)
      .multiplyScalar(orbitConfig.visualRadius * ORRERY_PLANET_CAMERA_DISTANCE_FACTOR)
      .add(planetPosition);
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
