import * as THREE from 'three';
import { ORRERY_BODY_FADE_MS } from './orrery-scene.config';
import type {
  OrreryAtmosphereGlowObject,
  OrreryPlanetLayerObject,
  OrreryPlanetMaterial,
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
} from './orrery-scene.types';

export class OrreryFocusFadeController {
  private activePlanetId: string | null = null;
  private startOpacity = 1;
  private opacity = 1;
  private transitionStartMs: number | null = null;

  update(selectedPlanetId: string | null, timestampMs: number): number {
    if (selectedPlanetId !== this.activePlanetId) {
      this.activePlanetId = selectedPlanetId;
      this.startOpacity = this.opacity;
      this.transitionStartMs = timestampMs;
    }

    if (this.transitionStartMs === null) return this.opacity;
    const targetOpacity = selectedPlanetId === null ? 1 : 0;
    const progress = Math.min(
      1,
      Math.max(0, (timestampMs - this.transitionStartMs) / ORRERY_BODY_FADE_MS)
    );
    this.opacity = THREE.MathUtils.lerp(this.startOpacity, targetOpacity, progress);
    if (progress === 1) this.transitionStartMs = null;
    return this.opacity;
  }
}

export function applyOrreryFocusVisibility(
  scene: THREE.Scene,
  planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  hitAreaMeshes: ReadonlyMap<string, THREE.Mesh>,
  planetMaterials: ReadonlyMap<string, OrreryPlanetMaterial>,
  planetLayers: ReadonlyMap<string, readonly OrreryPlanetLayerObject[]>,
  atmosphereGlows: ReadonlyMap<string, OrreryAtmosphereGlowObject>,
  selectedPlanetId: string | null,
  hiddenBodyOpacity: number,
  sunGlow: OrrerySunGlowObjects | null,
  sunShine: OrrerySunShineObjects | null
): void {
  for (const [planetId, mesh] of planetMeshes) {
    const opacity = selectedPlanetId === planetId ? 1 : hiddenBodyOpacity;
    mesh.visible = opacity > 0;
    const focusOpacity = planetMaterials.get(planetId)?.uniforms.uFocusOpacity;
    if (focusOpacity) focusOpacity.value = opacity;
    const hitArea = hitAreaMeshes.get(planetId);
    if (hitArea) hitArea.visible = !selectedPlanetId || selectedPlanetId === planetId;
    for (const layer of planetLayers.get(planetId) ?? []) {
      layer.mesh.visible = opacity > 0;
      layer.material.uniforms.uOpacity.value *= opacity;
    }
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
    if (interactionKind === 'orbit' || interactionKind === 'orbit-hit') {
      object.visible = selectedPlanetId === null;
    }
  });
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
