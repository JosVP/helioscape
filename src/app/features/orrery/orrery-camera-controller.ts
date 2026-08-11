import * as THREE from 'three';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  ORRERY_CAMERA_TRANSITION_MS,
  ORRERY_PLANET_CAMERA_DISTANCE_FACTOR,
} from './orrery-scene.config';
import { getOrreryBodyVisualRadius } from './orrery-body-focus';
import { getPlanetFocusViewConfig } from './orrery-focus.config';
import { getPlanetNavigationDirection } from '@app/shared/config/planet-navigation.config';
import { expandOrreryPresentedBodyIds,
  resolveOrreryBodyFocusDistance } from './orrery-moon-focus';
import { getOrreryFocusSystemId, OrreryCarouselPlacer } from './orrery-carousel-placement';
import {
  FULL_ORRERY_SAFE_FRAME,
  getVisibleViewportSize,
  resolveOrreryZoomEasing,
  type OrrerySafeFrame,
  type OrreryViewportSize,
} from './orrery-camera-math';
export { getVisibleViewportSize, resolveOrreryZoomEasing } from './orrery-camera-math';
type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;
interface OrreryCarouselTransition {
  readonly outgoingId: string;
  readonly incomingId: string;
  readonly direction: -1 | 1;
  readonly startMs: number;
}
export interface OrreryCameraFrame {
  readonly presentedBodyIds: readonly string[];
  readonly carouselActive: boolean;
}
export class OrreryCameraController {
  private readonly overviewPosition = new THREE.Vector3(
    DEFAULT_ORRERY_CAMERA_CONFIG.position.x, DEFAULT_ORRERY_CAMERA_CONFIG.position.y,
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
  private carousel: OrreryCarouselTransition | null = null;
  private zoomOutPlanetId: string | null = null;
  private readonly carouselPlacer: OrreryCarouselPlacer;
  constructor(
    private readonly getCamera: () => OrreryCamera,
    private readonly getSelectedPlanetId: () => string | null,
    private readonly planetMeshes: ReadonlyMap<string, THREE.Mesh>,
    private readonly getSafeFrame: () => OrrerySafeFrame = () => FULL_ORRERY_SAFE_FRAME,
  ) {
    this.carouselPlacer = new OrreryCarouselPlacer(
      this.getCamera, this.planetMeshes, this.getSafeFrame, this.viewDirection,
    );
  }
  isFocusSettled(planetId: string | null): boolean {
    return planetId !== null &&
      this.activePlanetId === planetId &&
      this.transitionStartMs === null &&
      this.carousel === null;
  }
  update(timestampMs: number): OrreryCameraFrame {
    const camera = this.getCamera();
    const selectedPlanetId = this.resolveSelectedPlanetId();
    if (selectedPlanetId !== this.activePlanetId) {
      const previousPlanetId = this.activePlanetId;
      this.activePlanetId = selectedPlanetId;
      this.zoomOutPlanetId = previousPlanetId && !selectedPlanetId ? previousPlanetId : null;
      if (previousPlanetId && selectedPlanetId &&
          getOrreryFocusSystemId(previousPlanetId, this.planetMeshes) !==
            getOrreryFocusSystemId(selectedPlanetId, this.planetMeshes)) {
        const previousSystemId = getOrreryFocusSystemId(previousPlanetId, this.planetMeshes);
        const selectedSystemId = getOrreryFocusSystemId(selectedPlanetId, this.planetMeshes);
        this.carousel = {
          outgoingId: previousPlanetId,
          incomingId: selectedPlanetId,
          direction: getPlanetNavigationDirection(previousSystemId, selectedSystemId),
          startMs: timestampMs,
        };
        this.transitionStartMs = null;
      } else {
        this.carousel = null;
        this.transitionStartMs = timestampMs;
        this.startPosition.copy(camera.position);
        this.startTarget.copy(this.currentTarget);
      }
    }
    this.resolveDestination(selectedPlanetId);
    if (this.carousel) return this.updateCarousel(camera, timestampMs);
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
    const presentedPlanetIds = selectedPlanetId
      ? [selectedPlanetId]
      : this.zoomOutPlanetId ? [this.zoomOutPlanetId] : [];
    if (progress === 1 && !selectedPlanetId) this.zoomOutPlanetId = null;
    return {
      presentedBodyIds: expandOrreryPresentedBodyIds(presentedPlanetIds, this.planetMeshes),
      carouselActive: false,
    };
  }
  private updateCarousel(camera: OrreryCamera, timestampMs: number): OrreryCameraFrame {
    const carousel = this.carousel;
    if (!carousel) return { presentedBodyIds: [], carouselActive: false };
    camera.position.copy(this.destinationPosition);
    this.currentTarget.copy(this.destinationTarget);
    camera.lookAt(this.currentTarget);
    camera.updateMatrixWorld();
    const progress = Math.min(1, Math.max(
      0, (timestampMs - carousel.startMs) / ORRERY_CAMERA_TRANSITION_MS,
    ));
    const easedProgress = resolveOrreryZoomEasing(progress);
    this.carouselPlacer.placeSystem(carousel.outgoingId, -carousel.direction * easedProgress);
    this.carouselPlacer.placeSystem(carousel.incomingId, carousel.direction * (1 - easedProgress));
    if (progress === 1) this.carousel = null;
    return {
      presentedBodyIds: expandOrreryPresentedBodyIds(
        [carousel.outgoingId, carousel.incomingId], this.planetMeshes, true,
      ),
      carouselActive: true,
    };
  }
  private resolveSelectedPlanetId(): string | null {
    const planetId = this.getSelectedPlanetId();
    return planetId && this.planetMeshes.has(planetId) ? planetId : null;
  }
  private resolveDestination(planetId: string | null): void {
    if (!planetId) {
      this.destinationPosition.copy(this.overviewPosition);
      this.destinationTarget.copy(this.overviewTarget);
      return;
    }
    const planetPosition = this.planetMeshes.get(planetId)?.position;
    const mesh = this.planetMeshes.get(planetId);
    if (!planetPosition || !mesh) return;
    const focus = getPlanetFocusViewConfig(planetId);
    const zoom = Math.max(0.1, focus.zoom);
    const defaultFocusDistance = (getOrreryBodyVisualRadius(planetId, mesh) *
      ORRERY_PLANET_CAMERA_DISTANCE_FACTOR) / zoom;
    const focusDistance = resolveOrreryBodyFocusDistance(
      planetId, mesh, this.planetMeshes, defaultFocusDistance,
    );
    const camera = this.getCamera();
    const viewport = this.getSafeViewportSize(camera, focusDistance);
    const viewDirection = this.viewDirection;
    this.resolveScreenBasis(camera, viewDirection);
    this.focusOffset
      .copy(this.screenRight)
      .multiplyScalar(-focus.offsetX * viewport.width)
      .addScaledVector(this.screenUp, -focus.offsetY * viewport.height);
    this.destinationTarget.copy(planetPosition).add(this.focusOffset);
    this.destinationPosition
      .copy(viewDirection)
      .multiplyScalar(focusDistance)
      .add(this.destinationTarget);
  }
  private resolveScreenBasis(camera: OrreryCamera, viewDirection: THREE.Vector3): void {
    this.screenRight.crossVectors(camera.up, viewDirection).normalize();
    if (this.screenRight.lengthSq() < 0.001) this.screenRight.set(1, 0, 0);
    this.screenUp.crossVectors(viewDirection, this.screenRight).normalize();
  }
  private getSafeViewportSize(camera: OrreryCamera, distance: number): OrreryViewportSize {
    const viewport = getVisibleViewportSize(camera, distance);
    const safeFrame = this.getSafeFrame();
    return {
      width: viewport.width * safeFrame.widthRatio,
      height: viewport.height * safeFrame.heightRatio,
    };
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
