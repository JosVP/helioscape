import type { OrreryInfrastructurePreset, OrreryLaserConstellationConfig } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryLaserConstellationResources } from './orrery-laser-constellation-builder';

const DEGREES_TO_RADIANS = Math.PI / 180;
const INWARD_AXIS = new THREE.Vector3(0, -1, 0);
const BEAM_AXIS = new THREE.Vector3(0, 1, 0);

export function updateMarsLaserConstellation(
  resources: OrreryLaserConstellationResources,
  preset: OrreryInfrastructurePreset,
  config: OrreryLaserConstellationConfig,
  mars: THREE.Mesh,
  currentGameYear: number,
  firing: boolean
): void {
  const marsRadius = getMeshRadius(mars);
  const planeCount = config.orbitPlaneInclinationsDegrees.length;
  resources.units.forEach((unit, index) => {
    const planeIndex = index % planeCount;
    const slotIndex = Math.floor(index / planeCount);
    const unitsInPlane = countUnitsInPlane(config.count, planeCount, planeIndex);
    const orbitRadius =
      marsRadius * (preset.orbitRadiusFactor + planeIndex * config.orbitRadiusStepFactor);
    const phase =
      (currentGameYear / config.orbitPeriodYears) * Math.PI * 2 +
      (slotIndex / unitsInPlane) * Math.PI * 2 +
      (config.orbitPlanePhaseDegrees[planeIndex] ?? 0) * DEGREES_TO_RADIANS;
    const localPosition = getOrbitPosition(
      orbitRadius,
      phase,
      config.orbitPlaneInclinationsDegrees[planeIndex] ?? 0,
      planeIndex
    );
    unit.position.copy(mars.position).add(localPosition);
    unit.scale.setScalar(marsRadius * preset.scale);
    const target = mars.position
      .clone()
      .addScaledVector(localPosition.clone().normalize(), marsRadius * 0.99);
    unit.quaternion.setFromUnitVectors(INWARD_AXIS, target.clone().sub(unit.position).normalize());
    const beam = resources.beams[index];
    if (!beam) return;
    beam.visible = firing;
    if (firing) {
      const emitterTip = unit.position
        .clone()
        .addScaledVector(
          target.clone().sub(unit.position).normalize(),
          marsRadius * preset.scale * 0.49
        );
      placeBeam(beam, emitterTip, target, marsRadius);
    }
  });
}

function placeBeam(
  beam: THREE.Group,
  start: THREE.Vector3,
  end: THREE.Vector3,
  marsRadius: number
): void {
  const direction = end.clone().sub(start);
  const length = direction.length();
  beam.position.copy(start).add(end).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(BEAM_AXIS, direction.normalize());
  const glow = beam.getObjectByName('laser-beam-glow');
  const core = beam.getObjectByName('laser-beam-core');
  glow?.scale.set(marsRadius * 0.018, length, marsRadius * 0.018);
  core?.scale.set(marsRadius * 0.006, length * 1.002, marsRadius * 0.006);
}

function getOrbitPosition(
  radius: number,
  phase: number,
  inclinationDegrees: number,
  planeIndex: number
): THREE.Vector3 {
  return new THREE.Vector3(Math.cos(phase) * radius, 0, Math.sin(phase) * radius)
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), inclinationDegrees * DEGREES_TO_RADIANS)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), planeIndex * 0.73);
}

function countUnitsInPlane(count: number, planeCount: number, planeIndex: number): number {
  return Math.ceil((count - planeIndex) / planeCount);
}

function getMeshRadius(mesh: THREE.Mesh): number {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere?.radius ?? 1;
}
