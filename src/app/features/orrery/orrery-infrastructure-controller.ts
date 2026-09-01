import type { EuropaImpactMissionState, OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryInfrastructureRenderState } from './orrery-infrastructure-builder';
import { updateMarsLaserConstellation } from './orrery-laser-constellation-frame';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';
import { getVenusShadeRelativePhase } from './orrery-venus-shade-frame';
import { VenusLightingTransition } from './orrery-venus-lighting-transition';
import {
  getEuropaDebrisHaloOpacity,
  isMarsLaserWarmingActive,
  isOrreryInfrastructureActive,
  type OrreryInfrastructureSnapshot,
} from './orrery-infrastructure-visibility';

const DEGREES_TO_RADIANS = Math.PI / 180;

export class OrreryInfrastructureController {
  private readonly venusLighting = new VenusLightingTransition();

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
    presentedBodyIds: readonly string[] | null,
    timestampMs = performance.now()
  ): void {
    this.updateVenusShadeSystem(
      snapshot, planetMeshes, currentGameYear, presentedBodyIds, timestampMs
    );
    this.presets.forEach((preset) => {
      if (isVenusShadePreset(preset.id)) return;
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

  getVenusLightingOverride(timestampMs = performance.now()): number {
    return this.venusLighting.sample(timestampMs);
  }

  private updateVenusShadeSystem(
    snapshot: OrreryInfrastructureSnapshot,
    planetMeshes: ReadonlyMap<string, THREE.Mesh>,
    currentGameYear: number,
    presentedBodyIds: readonly string[] | null,
    timestampMs: number
  ): void {
    let lightingTarget = -1;
    const presets = this.presets.filter((preset) => isVenusShadePreset(preset.id));
    const object = presets.length > 0 ? this.state.objects.get(presets[0].id) : undefined;
    const venus = planetMeshes.get('venus');
    if (!object) return;
    const regulator = presets.find((preset) => preset.id === 'venus-day-night-mirrors');
    const cooling = presets.find((preset) =>
      preset.id !== 'venus-day-night-mirrors' &&
      (this.isForcedVisible(preset.id) || isOrreryInfrastructureActive(preset, snapshot))
    );
    const regulatorActive = regulator &&
      (this.isForcedVisible(regulator.id) || isOrreryInfrastructureActive(regulator, snapshot));
    const activePreset = regulatorActive ? regulator : cooling;
    object.visible = Boolean(
      venus && activePreset &&
      (presentedBodyIds === null || presentedBodyIds.includes('venus'))
    );
    if (object.visible && venus && activePreset) {
      updateSpecialInfrastructure(object, activePreset, venus, currentGameYear);
      if (activePreset.visualModel === 'day-night-regulator') {
        const period = activePreset.dayNightVisualPeriodYears ?? 20;
        const progress = THREE.MathUtils.euclideanModulo(currentGameYear, period) / period;
        lightingTarget = Math.cos(getVenusShadeRelativePhase(progress)) > 0 ? 0 : 1;
      } else if (activePreset.visualModel === 'shade-array') {
        lightingTarget = 0;
      }
    }
    this.venusLighting.setTarget(lightingTarget, timestampMs);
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

function isVenusShadePreset(presetId: string): boolean {
  return presetId === 'venus-dedicated-shade' ||
    presetId === 'venus-dyson-shade' ||
    presetId === 'venus-day-night-mirrors';
}

function getMeshRadius(mesh: THREE.Mesh): number {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere?.radius ?? 1;
}
