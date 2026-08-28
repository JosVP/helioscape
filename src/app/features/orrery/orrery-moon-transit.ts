import type { JovianMoonMissionState } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryMoonObject } from './orrery-scene.types';
import { getOrreryBodyVisualRadius } from './orrery-body-focus';
import { resolveTransitArrivalPosition } from './orrery-transit-endpoints';
import {
  applyTransitEasing,
  buildProgradeInwardTransitCurve,
  createGradientTrailMaterial,
  resolveProgradeImpactPosition,
  sampleTransitPosition,
  sampleTransitTrail,
  updateGradientTrail,
} from './orrery-transit-trajectory';

export function createTransitTrail(color: string): THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const material = createGradientTrailMaterial(0.7);
  material.uniforms['uColor']?.value.set(color);
  return new THREE.Line(
    new THREE.BufferGeometry(),
    material,
  );
}

export function updateTransitMoon(
  moon: OrreryMoonObject,
  origin: THREE.Mesh | undefined,
  destination: THREE.Mesh | undefined,
  destinationId: string,
  mission: JovianMoonMissionState,
  visualGameYear: number,
  opacity: number,
  planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  moons: ReadonlyMap<string, OrreryMoonObject>,
): void {
  if (!origin || !destination || mission.departureYear === null || mission.arrivalYear === null) return;
  const duration = Math.max(Number.EPSILON, mission.arrivalYear - mission.departureYear);
  const progress = Math.min(1, Math.max(0, (visualGameYear - mission.departureYear) / duration));
  const easedProgress = applyTransitEasing(progress, 'linear');
  const start = moon.transitStartPosition ?? getLiveMoonPosition(moon, origin);
  const arrivalCenter = resolveTransitArrivalPosition(
    destinationId,
    destination.position,
    mission.arrivalYear - visualGameYear,
    planetMeshes,
    moons,
  );
  const end = moon.transitEndPosition ?? (mission.outcome === 'impact'
    ? resolveProgradeImpactPosition(
      arrivalCenter,
      getOrreryBodyVisualRadius(destinationId, destination) +
        getOrreryBodyVisualRadius(moon.id, moon.mesh),
    )
    : arrivalCenter);
  moon.transitStartPosition = start;
  moon.transitEndPosition = end;
  const curve = buildProgradeInwardTransitCurve(start, end);
  moon.mesh.position.copy(sampleTransitPosition(curve, easedProgress));
  moon.hitArea.position.copy(moon.mesh.position);
  moon.mesh.material.opacity = opacity;
  updateGradientTrail(moon.transitTrail, sampleTransitTrail(curve, easedProgress, 0.12, 8));
  moon.transitTrail.material.uniforms['uColor']?.value.set(moon.mesh.material.color);
  const opacityUniform = moon.transitTrail.material.uniforms['uOpacity'];
  if (opacityUniform) opacityUniform.value = opacity * 0.7;
  moon.transitTrail.visible = progress > 0 && progress < 1 && opacity > 0;
}

function getLiveMoonPosition(moon: OrreryMoonObject, parent: THREE.Mesh): THREE.Vector3 {
  const radius = moon.orbit.geometry.parameters.radius as number;
  return new THREE.Vector3(Math.cos(moon.angle) * radius, Math.sin(moon.angle) * radius, 0)
    .applyQuaternion(moon.orbit.quaternion)
    .add(parent.position);
}
