import * as THREE from 'three';
import { getOrreryBodyVisualRadius } from './orrery-body-focus';
import { getVisibleViewportSize, type OrrerySafeFrame } from './orrery-camera-math';
import { getPlanetFocusViewConfig } from './orrery-focus.config';
import { resolveOrreryBodyFocusDistance } from './orrery-moon-focus';
import { ORRERY_PLANET_CAMERA_DISTANCE_FACTOR } from './orrery-scene.config';
import { setOrreryFocusNdc } from './orrery-focus-frame';

type OrreryCamera = THREE.OrthographicCamera | THREE.PerspectiveCamera;

export function getOrreryFocusSystemId(
  bodyId: string,
  focusMeshes: ReadonlyMap<string, THREE.Mesh>,
): string {
  const parentId = focusMeshes.get(bodyId)?.userData['parentId'];
  return typeof parentId === 'string' ? parentId : bodyId;
}

export class OrreryCarouselPlacer {
  private readonly desiredPosition = new THREE.Vector3();
  private readonly translation = new THREE.Vector3();
  private readonly screenRight = new THREE.Vector3();
  private readonly screenUp = new THREE.Vector3();
  private readonly focusNdc = new THREE.Vector2();

  constructor(
    private readonly getCamera: () => OrreryCamera,
    private readonly focusMeshes: ReadonlyMap<string, THREE.Mesh>,
    private readonly getSafeFrame: () => OrrerySafeFrame,
    private readonly viewDirection: THREE.Vector3,
  ) {}

  placeSystem(bodyId: string, horizontalPages: number): void {
    const mesh = this.focusMeshes.get(bodyId);
    if (!mesh) return;
    const focus = getPlanetFocusViewConfig(bodyId);
    const defaultDistance = (getOrreryBodyVisualRadius(bodyId, mesh) *
      ORRERY_PLANET_CAMERA_DISTANCE_FACTOR) / Math.max(0.1, focus.zoom);
    const distance = resolveOrreryBodyFocusDistance(
      bodyId, mesh, this.focusMeshes, defaultDistance,
    );
    const camera = this.getCamera();
    const viewport = getVisibleViewportSize(camera, distance);
    const safeFrame = this.getSafeFrame();
    this.resolveScreenBasis(camera);
    setOrreryFocusNdc(this.focusNdc, safeFrame);
    this.desiredPosition.copy(camera.position).addScaledVector(this.viewDirection, -distance);
    this.desiredPosition.addScaledVector(
      this.screenRight,
      this.focusNdc.x * viewport.width / 2 +
        horizontalPages * viewport.width * safeFrame.widthRatio,
    );
    this.desiredPosition.addScaledVector(
      this.screenUp,
      this.focusNdc.y * viewport.height / 2,
    );
    this.translation.subVectors(this.desiredPosition, mesh.position);
    const systemId = getOrreryFocusSystemId(bodyId, this.focusMeshes);
    for (const [candidateId, candidateMesh] of this.focusMeshes) {
      if (getOrreryFocusSystemId(candidateId, this.focusMeshes) === systemId) {
        candidateMesh.position.add(this.translation);
      }
    }
  }

  private resolveScreenBasis(camera: OrreryCamera): void {
    this.screenRight.crossVectors(camera.up, this.viewDirection).normalize();
    if (this.screenRight.lengthSq() < 0.001) this.screenRight.set(1, 0, 0);
    this.screenUp.crossVectors(this.viewDirection, this.screenRight).normalize();
  }
}
