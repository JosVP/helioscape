import type { EuropaImpactMissionState, OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryInfrastructureRenderState } from './orrery-infrastructure-builder';
import { updateMarsLaserConstellation } from './orrery-laser-constellation-frame';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';
import {
  getEuropaDebrisHaloOpacity,
  isMarsLaserWarmingActive,
  isOrreryInfrastructureActive,
  type OrreryInfrastructureSnapshot,
} from './orrery-infrastructure-visibility';

const DEGREES_TO_RADIANS = Math.PI / 180;

export class OrreryInfrastructureController {
  constructor(
    private readonly state: OrreryInfrastructureRenderState,
    private readonly presets: readonly OrreryInfrastructurePreset[],
    private readonly isForcedVisible: (presetId: string) => boolean = () => false
  ) {}

  update(
    snapshot: OrreryInfrastructureSnapshot,
    planetMeshes: ReadonlyMap<string, THREE.Mesh>,
    camera: THREE.Camera,
    currentGameYear: number,
    europaMission: EuropaImpactMissionState,
    presentedBodyIds: readonly string[] | null
  ): void {
    this.presets.forEach((preset) => {
      const object = this.state.objects.get(preset.id);
      const anchor = planetMeshes.get(preset.anchorId);
      if (!object) return;
      const anchorPresented =
        presentedBodyIds === null || presentedBodyIds.includes(preset.anchorId);
      const forcedVisible = this.isForcedVisible(preset.id);
      object.visible =
        Boolean(anchor) &&
        anchorPresented &&
        (forcedVisible || isOrreryInfrastructureActive(preset, snapshot));
      if (!object.visible || !anchor) return;
      if (preset.laserConstellation) return;
      if (preset.visualModel) {
        updateSpecialInfrastructure(object, preset, anchor, currentGameYear);
        return;
      }
      this.placeObject(object, preset, anchor, camera);
    });
    this.updateLaserConstellation(snapshot, planetMeshes.get('mars'), currentGameYear);
    this.updateDebrisHalo(
      currentGameYear,
      europaMission,
      planetMeshes.get('venus'),
      presentedBodyIds === null || presentedBodyIds.includes('venus')
    );
  }

  private placeObject(
    object: THREE.Group,
    preset: OrreryInfrastructurePreset,
    anchor: THREE.Mesh,
    camera: THREE.Camera
  ): void {
    const radius = getMeshRadius(anchor);
    if (preset.archetype === 'ring') {
      object.position.copy(anchor.position);
      object.scale.setScalar(radius * preset.orbitRadiusFactor);
      object.rotation.set(Math.PI / 2, 0, preset.inclinationDegrees * DEGREES_TO_RADIANS);
      return;
    }
    const angle = preset.orbitAngleDegrees * DEGREES_TO_RADIANS;
    const inclination = preset.inclinationDegrees * DEGREES_TO_RADIANS;
    const orbitRadius = radius * preset.orbitRadiusFactor;
    object.position.set(
      anchor.position.x + Math.cos(angle) * orbitRadius,
      anchor.position.y + Math.sin(inclination) * orbitRadius,
      anchor.position.z + Math.sin(angle) * orbitRadius
    );
    object.scale.setScalar(radius * preset.scale);
    object.quaternion.copy(camera.quaternion);
  }

  private updateLaserConstellation(
    snapshot: OrreryInfrastructureSnapshot,
    mars: THREE.Mesh | undefined,
    currentGameYear: number
  ): void {
    const preset = this.presets.find((entry) => entry.id === 'mars-laser-arrays');
    const resources = this.state.laserConstellation;
    if (!preset?.laserConstellation || !resources || !mars) {
      resources?.beams.forEach((beam) => (beam.visible = false));
      return;
    }
    updateMarsLaserConstellation(
      resources,
      preset,
      preset.laserConstellation,
      mars,
      currentGameYear,
      resources.group.visible &&
        (this.isForcedVisible(preset.id) || isMarsLaserWarmingActive(snapshot))
    );
  }

  private updateDebrisHalo(
    currentGameYear: number,
    mission: EuropaImpactMissionState,
    venus: THREE.Mesh | undefined,
    venusPresented: boolean
  ): void {
    const opacity = getEuropaDebrisHaloOpacity(currentGameYear, mission);
    this.state.debrisHalo.visible = Boolean(venus) && venusPresented && opacity > 0;
    this.state.debrisHalo.material.opacity = opacity * 0.42;
    if (!venus || opacity <= 0) return;
    const radius = getMeshRadius(venus);
    this.state.debrisHalo.position.copy(venus.position);
    this.state.debrisHalo.scale.setScalar(radius * 1.65);
  }
}

function getMeshRadius(mesh: THREE.Mesh): number {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere?.radius ?? 1;
}
