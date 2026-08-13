import * as THREE from 'three';
import { ORRERY_BODY_FADE_MS } from './orrery-scene.config';
import { resolveStandardMotionEasing } from '@app/shared/config/motion.config';
import type {
  OrreryAtmosphereGlowObject,
  OrreryPlanetMaterial,
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
} from './orrery-scene.types';

export class OrreryFocusFadeController {
  private readonly transition = new OrreryOpacityTransitionController();
  private activePlanetId: string | null = null;

  update(selectedPlanetId: string | null, timestampMs: number): number {
    if (selectedPlanetId !== this.activePlanetId) {
      this.activePlanetId = selectedPlanetId;
    }
    return this.transition.update(selectedPlanetId ? 0 : 1, timestampMs, ORRERY_BODY_FADE_MS);
  }
}

export class OrreryOpacityTransitionController {
  private targetOpacity = 1;
  private startOpacity = 1;
  private opacity = 1;
  private transitionStartMs: number | null = null;

  update(targetOpacity: 0 | 1, timestampMs: number, durationMs: number): number {
    if (targetOpacity !== this.targetOpacity) {
      this.targetOpacity = targetOpacity;
      this.startOpacity = this.opacity;
      this.transitionStartMs = timestampMs;
    }
    if (this.transitionStartMs === null) return this.opacity;
    const progress = Math.min(
      1,
      Math.max(0, (timestampMs - this.transitionStartMs) / durationMs),
    );
    const easedProgress = resolveStandardMotionEasing(progress);
    this.opacity = THREE.MathUtils.lerp(this.startOpacity, targetOpacity, easedProgress);
    if (progress === 1) this.transitionStartMs = null;
    return this.opacity;
  }
}

export function applyOrreryFocusVisibility(
  scene: THREE.Scene,
  planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  hitAreaMeshes: ReadonlyMap<string, THREE.Mesh>,
  planetMaterials: ReadonlyMap<string, OrreryPlanetMaterial>,
  atmosphereGlows: ReadonlyMap<string, OrreryAtmosphereGlowObject>,
  selectedPlanetId: string | null,
  hiddenBodyOpacity: number,
  sunGlow: OrrerySunGlowObjects | null,
  sunShine: OrrerySunShineObjects | null,
  presentedPlanetIds: readonly string[] = [],
): void {
  for (const [planetId, mesh] of planetMeshes) {
    const isPresented = selectedPlanetId === planetId || presentedPlanetIds.includes(planetId);
    const opacity = isPresented ? 1 : hiddenBodyOpacity;
    mesh.visible = opacity > 0;
    updateChildOpacity(mesh, opacity);
    const focusOpacity = planetMaterials.get(planetId)?.uniforms.uFocusOpacity;
    if (focusOpacity) focusOpacity.value = opacity;
    const hitArea = hitAreaMeshes.get(planetId);
    if (hitArea) hitArea.visible = !selectedPlanetId || selectedPlanetId === planetId;
    const atmosphere = atmosphereGlows.get(planetId);
    if (atmosphere) {
      atmosphere.mesh.visible &&= opacity > 0;
      atmosphere.material.uniforms.uFocusOpacity.value = opacity;
    }
  }

  const sunOpacity = hiddenBodyOpacity;
  const sun = scene.getObjectByName('orrery-sun');
  const dyson = scene.getObjectByName('orrery-dyson-shell');
  setObjectOpacity(sun, sunOpacity, 1);
  setObjectOpacity(dyson, sunOpacity);
  if (sunGlow) setSpriteOpacity(sunGlow.sprite, sunOpacity);
  if (sunShine) setSpriteOpacity(sunShine.sprite, sunOpacity);
  scene.traverse((object) => {
    const interactionKind = object.userData['interactionKind'];
    if (
      interactionKind === 'orbit' ||
      interactionKind === 'orbit-hit' ||
      interactionKind === 'ambient-belt'
    ) {
      object.visible = selectedPlanetId === null;
    }
  });
}

function updateChildOpacity(mesh: THREE.Mesh, opacity: number): void {
  for (const child of mesh.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      const baseOpacity = material.userData['baseOpacity'];
      if (typeof baseOpacity === 'number') material.opacity = baseOpacity * opacity;
    }
  }
}

function setObjectOpacity(
  object: THREE.Object3D | undefined,
  opacity: number,
  baseOpacity?: number
): void {
  if (!(object instanceof THREE.Mesh)) return;
  object.visible = opacity > 0;
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  for (const material of materials) material.opacity = (baseOpacity ?? material.opacity) * opacity;
}

function setSpriteOpacity(sprite: THREE.Sprite, opacity: number): void {
  sprite.visible = opacity > 0;
  sprite.material.opacity *= opacity;
}
